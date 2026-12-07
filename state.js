let currentPhaseIdx = 0;
let safetyScore = 100;
let activeChat = 'shadow';
let phaseChatKey = 'shadow';
let leakedItems = [];
let earnedBadges = new Set();
let gameStarted = false;
let gameEnded = false;
let endReasonSummary = '';
let kubaHelped = false;
let kubaStep = 0;
let terkaStep = 0;
let terkaRead = false;
let terrariaRead = false;
let privacySaved = false;
let attackerSuspected = false;

const READ_COOLDOWN_MS = 3000;
// u toho "PHASE_READ_DELAY_MS = 7000" tak je cooldown mezi odpovedmi a ted je to nastavene na 7 sekund
const PHASE_READ_DELAY_MS = 7000;
let isLockedByCooldown = false;
let isSubmittingChoice = false;
let cooldownInterval = null;
let nextPhaseTimeout = null;
let actionCooldownUntil = 0;

const messagesArea = document.getElementById('messagesArea');
const choicesGrid = document.getElementById('choicesGrid');
const feedbackBanner = document.getElementById('feedbackBanner');
const typingBar = document.getElementById('typingBar');

function uiIcon(name, className = 'ui-icon') {
  const paths = {
    alertTriangle: '<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    checkCircle: '<path d="M20 11.1V12a8 8 0 1 1-4.7-7.3"/><path d="m9 11 3 3L22 4"/>',
    lightbulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.1 14a7 7 0 1 0-6.2 0c.5.3.8.8.9 1.4l.2 1.6h4l.2-1.6c.1-.6.4-1.1.9-1.4Z"/>',
    refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12"/><path d="M4 12l2.8 5a7 7 0 0 0 11.6-2"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/>',
    shieldAlert: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  };
  if (!paths[name]) throw new Error(`Unknown UI icon: ${name}`);
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function isActionOnCooldown() {
  const now = Date.now();
  if (now < actionCooldownUntil) return true;
  actionCooldownUntil = now + 1500;
  return false;
}

function startChoiceCooldown(durationMs = READ_COOLDOWN_MS) {
  clearInterval(cooldownInterval);
  if (gameEnded) return;
  isLockedByCooldown = true;

  const btns = choicesGrid.querySelectorAll('.choice-btn');
  btns.forEach(b => b.disabled = true);

  const pill = document.getElementById('cooldownBadge');
  const bar = document.getElementById('cooldownBarFill');
  pill.style.display = 'inline-block';

  const startTime = Date.now();
  cooldownInterval = setInterval(() => {
    if (gameEnded) {
      clearInterval(cooldownInterval);
      pill.style.display = 'none';
      bar.style.width = '0%';
      return;
    }
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, durationMs - elapsed);
    const pct = Math.min(100, (elapsed / durationMs) * 100);

    bar.style.width = pct + '%';
    pill.textContent = `Přečti si zprávu (${Math.ceil(remaining / 1000)}s)`;

    if (remaining <= 0) {
      clearInterval(cooldownInterval);
      isLockedByCooldown = false;
      pill.style.display = 'none';
      bar.style.width = '0%';
      if (!isSubmittingChoice && !gameEnded) {
        choicesGrid.querySelectorAll('.choice-btn').forEach(b => b.disabled = false);
      }
    }
  }, 100);
}

// Bezpečné zastavení počítadla čtení – použije se, kdykoli se
// hráč už rozhodl a další uzamykání by ho jen matlo.
function stopChoiceCooldown() {
  if (cooldownInterval) {
    clearInterval(cooldownInterval);
    cooldownInterval = null;
  }
  isLockedByCooldown = false;
  const pill = document.getElementById('cooldownBadge');
  const bar = document.getElementById('cooldownBarFill');
  if (pill) pill.style.display = 'none';
  if (bar) bar.style.width = '0%';
}

function renderFinishedControls() {
  stopChoiceCooldown();
  document.getElementById('choicesPromptText').textContent = 'Simulace byla ukončena.';

  choicesGrid.innerHTML = `
    <div class="finished-banner">
      <div style="font-size:13px; color:#dbdee1;">
        <strong>Konverzace uzavřena:</strong> ${endReasonSummary || 'Simulace dokončena.'}
      </div>
      <div style="display:flex; gap:8px;">
        <button class="embed-btn" id="btnReopenCert">${uiIcon('award')}<span>Zobrazit Quizvy výsledky</span></button>
        <button class="embed-btn secondary" onclick="location.reload()">${uiIcon('refresh')}<span>Hrát znovu</span></button>
      </div>
    </div>
  `;
  document.getElementById('btnReopenCert').addEventListener('click', () => {
    document.getElementById('endModal').classList.add('open');
  });
}

const DEFAULT_SERVER_PING_MESSAGE = '⚠️ @everyone VAROVÁNÍ PRO VŠECHNY HRÁČE: Na serveru se pohybují podvodné účty (např. ShadowKing), které lákají mladší hráče na Discord pod záminkou rozdávání itemů a Discord Nitra. Nikam jim neposílejte fotky ani osobní údaje!';
const SERVER_PING_STORAGE_KEY = 'quizvy-server-ping-message';
let serverPingMessage = DEFAULT_SERVER_PING_MESSAGE;
try {
  const savedServerPing = window.localStorage.getItem(SERVER_PING_STORAGE_KEY);
  if (savedServerPing && savedServerPing.trim()) serverPingMessage = savedServerPing;
} catch (error) {
  console.warn('Uložené upozornění serveru se nepodařilo načíst.', error);
}

const chatHistories = {
  shadow: [],
  group: [],
  kuba: [
    {
      author: "Kuba_CZ",
      type: "friend",
      time: "14:12",
      text: "Čau, jdeš večer na Terrarii? Našel jsem mega dobrej seed."
    }
  ],
  terka: [
    {
      author: "Terka2011",
      type: "friend",
      time: "13:40",
      text: "Ahoj, nemáš prosím zápisky z přírodopisu?"
    }
  ],
  terraria: [
    {
      author: "Admin_Petr [MOD]",
      type: "friend",
      time: "Dnes 15:02",
      text: serverPingMessage
    }
  ]
};

let activeServerChannel = 'oznameni';
const SERVER_CHANNEL_LABELS = {
  pravidla: 'pravidla',
  oznameni: 'oznámení',
  'terraria-chat': 'terraria-chat',
  staveni: 'stavění',
  bossove: 'bossové',
  obchod: 'obchod-a-výměny',
  parta: 'hledám-partu'
};
const serverChannelHistories = {
  pravidla: [
    { author: 'Admin_Petr [MOD]', type: 'friend', time: 'Dnes 11:00', text: 'Chraňte své osobní údaje. Nikdy neposílejte heslo ani soukromé fotky.' },
    { author: 'Admin_Petr [MOD]', type: 'friend', time: 'Dnes 11:02', text: 'Výměny itemů řešte jen ve hře a s lidmi, kterým důvěřujete.' }
  ],
  'terraria-chat': [
    { author: 'Panraketka', type: 'friend', time: 'Dnes 14:32', text: 'Ahoj, kdo dnes večer hraje Terrarii?' },
    { author: 'Marek_GamingCZ', type: 'friend', time: 'Dnes 14:34', text: 'Já můžu, zrovna sháním tým na průzkum džungle.' }
  ],
  staveni: [
    { author: 'Marek_GamingCZ', type: 'friend', time: 'Dnes 13:15', text: 'Dokončil jsem základnu u spawnu. Pošlu screenshot až budu ve hře.' }
  ],
  bossove: [
    { author: 'hoňkajda', type: 'friend', time: 'Dnes 12:40', text: 'Kdo se přidá na Eye of Cthulhu? Připravte si prosím výbavu.' }
  ],
  obchod: [
    { author: 'Panraketka', type: 'friend', time: 'Dnes 12:05', text: 'Vyměním železnou rudu za pár léčivých lektvarů.' }
  ],
  parta: [
    { author: 'Kuba_CZ', type: 'friend', time: 'Dnes 10:20', text: 'Hledám parťáka na stavění a průzkum mapy.' }
  ]
};
