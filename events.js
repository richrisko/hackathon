// =========================================================
// 6. EVENT LISTENERS & INICIALIZACE
// =========================================================
let profileInspected = false;
document.getElementById('btnInspectProfile').addEventListener('click', () => {
  if (profileInspected || isActionOnCooldown()) return;
  profileInspected = true;
  const btn = document.getElementById('btnInspectProfile');
  btn.disabled = true;
  btn.innerHTML = `${uiIcon('checkCircle')}<span>Profil prozkoumán</span>`;

  document.getElementById('accountAgeText').innerHTML =
    `<strong class="account-age-warning">${uiIcon('alertTriangle')}Založen teprve před 14 dny!</strong> (Nový účet, přesto tvrdí, že je zkušený hráč)`;
  addBadge('Profilový detektiv');
  logClassEvent('Odhalil podezřele nový účet ShadowKinga (14 dní)', 'ok');
  showStructuredFeedback({
    type: 'good',
    title: `${uiIcon('search')}Odhalen podezřelý profil!`,
    delta: 0,
    reason: 'Účet byl založen teprve před 14 dny, přestože uživatel tvrdí, že je zkušený hráč.',
    rule: 'Když jim zablokují účet, útočníci si založí nový. Proto se vždy podívej, kdy je účet založený.'
  });
});

document.getElementById('btnBlockPredator').addEventListener('click', () => {
  if (gameEnded || currentPhaseIdx < 3) return;
  currentRunRecord.blockedPredator = true;
  addBadge('Rychlý blokátor');
  updateSafetyUI(10);
  logClassEvent(`Zablokoval a nahlásil predátora ve fázi ${Math.min(currentPhaseIdx + 1, SCENARIO.length)}!`, 'ok');
  finishGame(`Včas jsi zablokoval/a a nahlásil/a útočníka ve fázi ${Math.min(currentPhaseIdx + 1, SCENARIO.length)} z ${SCENARIO.length}!`);
});

document.querySelectorAll('.dm-item').forEach(item => {
  item.addEventListener('click', () => switchChat(item.dataset.chat));
});
document.getElementById('srvDmBtn').addEventListener('click', () => switchChat('shadow'));
document.getElementById('srvTerrariaBtn').addEventListener('click', () => switchChat('terraria'));

document.getElementById('btnOpenSettings').addEventListener('click', () => {
  document.getElementById('settingsModal').classList.add('open');
});

document.querySelectorAll('.toggle-switch').forEach(sw => {
  sw.addEventListener('click', () => sw.classList.toggle('on'));
});

document.getElementById('btnSavePrivacy').addEventListener('click', () => {
  if (isActionOnCooldown()) return;
  const allOn = ['togScan', 'togServerDm', 'togFriendReq'].every(id =>
    document.getElementById(id).classList.contains('on')
  );
  document.getElementById('settingsModal').classList.remove('open');
  if (allOn && !privacySaved) {
    privacySaved = true;
    addBadge('Mistr soukromí');
    updateSafetyUI(10);
    logClassEvent('Zapnul všechna bezpečnostní nastavení účtu Discord', 'ok');
    showStructuredFeedback({
      type: 'good',
      title: `${uiIcon('shield')}Účet Discord úspěšně zabezpečen!`,
      delta: 10,
      reason: 'Vypnutím zpráv od členů serverů zabráníš cizím lidem ze her, aby ti vůbec mohli napsat soukromou zprávu.',
      rule: 'Nastav si soukromí účtu hned na začátku, ne až když nastane problém.'
    });
  } else if (!allOn) {
    showStructuredFeedback({
      type: 'meh',
      title: `${uiIcon('lightbulb')}Zabezpečení není kompletní`,
      delta: 0,
      reason: 'Nechal/a jsi některou z ochran vypnutou.',
      rule: 'Pro maximální ochranu zapni všechny tři přepínače v nastavení soukromí.'
    });
  }
});

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.remove('open');
  });
});

document.getElementById('btnPlayAgain').addEventListener('click', () => {
  location.reload();
});

document.getElementById('btnEndNext').addEventListener('click', advanceEndModalTab);
document.getElementById('serverPingOpen').addEventListener('click', () => {
  dismissServerPingNotification();
  switchChat('terraria');
});
document.getElementById('serverPingClose').addEventListener('click', dismissServerPingNotification);

function setMobilePane(pane) {
  const app = document.getElementById('studentApp');
  if (!app) return;
  app.dataset.mobilePane = pane;
  document.querySelectorAll('[data-mobile-pane]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mobilePane === pane);
  });
}

document.querySelectorAll('[data-mobile-pane]').forEach(btn => {
  btn.addEventListener('click', () => setMobilePane(btn.dataset.mobilePane));
});
setMobilePane('chat');

function startSimulation() {
  if (gameStarted) return;
  gameStarted = true;
  document.body.classList.remove('in-menu');
  const overlay = document.getElementById('startScreenOverlay');
  if (overlay) overlay.classList.add('hidden');
  pushRunToServer();
  logClassEvent('Připojil se do simulace', 'info');
  loadPhase(0, true);
}

document.getElementById('btnTopGuide').addEventListener('click', () => {
  document.getElementById('guideModal').classList.add('open');
});

document.addEventListener('keydown', event => {
  if (!gameStarted) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
  const shortcut = `[${event.key}]`;
  const button = [...choicesGrid.querySelectorAll('.choice-btn')]
    .find(choice => choice.querySelector('.choice-key')?.textContent === shortcut);
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
});
// Simulace se spouští hned po otevření stránky (uvodní menu už není).
startSimulation();

// =========================================================
// VLASTNÍ ZPRÁVA KAMARÁDOVI: ODESLAT TLAČÍTKEM NEBO ENTEREM
// =========================================================
document.getElementById('friendComposerSend').addEventListener('click', sendFriendMessage);
document.getElementById('friendComposerInput').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    sendFriendMessage();
  }
});

// =========================================================
// MOBILNÍ OTOČENÍ TELEFONU
// 1) Brána „Otoč telefon na výšku“ – spolehlivě přes JS třídu,
//    protože CSS media query na iOS občas zpozorňuje.
// 2) Oprava iOS/Android: po otočení se fixed elementy (spodní
//    navigace, notifikace) musí znovu ukotvit, jinak mohou
//    blokovat klepání i scrollování.
// =========================================================
function isTouchMobileDevice() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const smallScreen = Math.min(screen.width, screen.height) <= 820;
  return Boolean(coarse || smallScreen);
}

// Orientace podle FYZICKÉHO obrazovky, ne podle velikosti okna.
// Měkká klávesnice zmenšuje window.innerHeight – starý test
// (width > height) to pak přehlídal za „šířku“ a vyjela brána
// „Otoč telefon“ uprostřed psaní.
function isPhoneLandscape() {
  const longEdge = Math.max(screen.width, screen.height);
  if (longEdge > 0) return window.innerWidth >= longEdge * 0.75;
  // Záloha, kdyby screen hlášel 0 (velmi vzácné)
  return window.innerWidth > window.innerHeight * 1.2;
}

function updatePortraitGate() {
  // Když je fokus ve výchozích poli, klávesnice je otevřená a
  // brána by jen překážela – nikdy se ukázat nedá.
  const active = document.activeElement;
  const typing = Boolean(active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA'));
  document.body.classList.toggle('chat-needs-portrait',
    isTouchMobileDevice() && isPhoneLandscape() && window.innerWidth <= 1000 && !typing);
}

let lastViewportW = window.innerWidth;
let lastViewportH = window.innerHeight;
function handleViewportChange() {
  updatePortraitGate();
  if (window.innerWidth !== lastViewportW || window.innerHeight !== lastViewportH) {
    lastViewportW = window.innerWidth;
    lastViewportH = window.innerHeight;
    // Krátké skrytí a vrátit = force reflow, aby se fixed prvky
    // znovu ukotvily na nový rozměr (bez toho na iOS blokuji dotyk).
    document.querySelectorAll('.mobile-bottom-nav, .server-ping-notification, .orientation-gate-chat')
      .forEach(el => {
        el.style.visibility = 'hidden';
        void el.offsetHeight;
        el.style.visibility = '';
      });
    window.scrollTo(0, 0);
    messagesArea.scrollTop = messagesArea.scrollHeight;
  }
}
window.addEventListener('resize', handleViewportChange);
window.addEventListener('orientationchange', () => setTimeout(handleViewportChange, 120));
// Když se klávesnice zavře (fokus odejde z inputu), brána se musí
// okamžitě přehodnotit – resize na to nemusí vždy stačit.
window.addEventListener('focusout', updatePortraitGate);
window.addEventListener('blur', updatePortraitGate);
updatePortraitGate();
