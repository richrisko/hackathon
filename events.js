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
    `<strong class="account-age-warning">${uiIcon('alertTriangle')}Účet je starý jen 14 dní.</strong> (Nový účet sám o sobě nic nedokazuje, ale jeho tvrzení si zaslouží ověřit.)`;
  addBadge('Profilový detektiv');
  logClassEvent('Odhalil podezřele nový účet ShadowKinga (14 dní)', 'ok');
  showStructuredFeedback({
    type: 'good',
    title: `${uiIcon('search')}Odhalen podezřelý profil!`,
    delta: 0,
    reason: 'Účet je nový, a přitom jeho majitel tvrdí, že je zkušený hráč. To není důkaz podvodu, ale je dobré nespěchat a nesdělovat mu soukromé věci.',
    rule: 'Profil ani stáří účtu nepotvrdí skutečnou identitu. Sleduj hlavně, jestli neznámý hráč respektuje tvoje hranice.'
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
  item.addEventListener('click', () => {
    switchChat(item.dataset.chat);
    closeMobileMenuAfterSelection();
  });
});
document.getElementById('srvDmBtn').addEventListener('click', () => {
  switchChat('shadow');
  closeMobileMenuAfterSelection();
});
document.getElementById('srvTerrariaBtn').addEventListener('click', () => {
  switchChat('terraria');
  closeMobileMenuAfterSelection();
});

document.getElementById('btnOpenSettings').addEventListener('click', () => {
  document.getElementById('settingsModal').classList.add('open');
});

document.querySelectorAll('.server-channel-item[data-server-channel]').forEach(item => {
  item.addEventListener('click', () => {
    switchServerChannel(item.dataset.serverChannel);
    closeMobileMenuAfterSelection();
  });
});
document.getElementById('serverChannelBack').addEventListener('click', () => {
  switchChat('shadow');
  closeMobileMenuAfterSelection();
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
      reason: 'Omezil/a jsi možnost, aby ti neznámí členové serverů psali soukromě.',
      rule: 'Nastav si soukromí předem. Když tě někdo tlačí do tajností nebo osobních věcí, řekni to dospělému, kterému věříš.'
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
document.getElementById('messageNotificationOpen').addEventListener('click', () => {
  const notification = document.getElementById('messageNotification');
  const { targetType, target } = notification.dataset;
  dismissMessageNotification();
  if (targetType === 'server') switchServerChannel(target);
  else if (targetType === 'chat') switchChat(target);
});
function setMobilePane(pane) {
  const app = document.getElementById('studentApp');
  if (!app) return;
  const previousPane = app.dataset.mobilePane;
  if (previousPane === pane) return;
  app.dataset.paneDirection = pane === 'channels' || previousPane === 'profile' ? 'left' : 'right';
  app.dataset.mobilePane = pane;
}

function closeMobileMenuAfterSelection() {
  if (window.matchMedia('(max-width: 920px)').matches) setMobilePane('chat');
}

setMobilePane('chat');

const mobileSwipeApp = document.getElementById('studentApp');
let mobileSwipeStart = null;
mobileSwipeApp.addEventListener('touchstart', event => {
  if (window.matchMedia('(min-width: 921px)').matches) return;
  if (event.target instanceof Element && event.target.closest('.choice-carousel-viewport')) return;

  const pane = mobileSwipeApp.dataset.mobilePane;
  if (pane !== 'chat' && pane !== 'channels' && pane !== 'profile') return;
  const touch = event.changedTouches[0];
  if (!touch) return;
  mobileSwipeStart = { x: touch.clientX, y: touch.clientY, pane };
}, { passive: true });
mobileSwipeApp.addEventListener('touchmove', event => {
  if (!mobileSwipeStart) return;
  const touch = event.changedTouches[0];
  if (!touch) return;
  const deltaX = touch.clientX - mobileSwipeStart.x;
  const deltaY = touch.clientY - mobileSwipeStart.y;
  const canNavigate =
    (mobileSwipeStart.pane === 'chat' && deltaX !== 0) ||
    (mobileSwipeStart.pane === 'channels' && deltaX < 0) ||
    (mobileSwipeStart.pane === 'profile' && deltaX > 0);
  if (
    canNavigate &&
    Math.abs(deltaX) > 8 &&
    Math.abs(deltaX) > Math.abs(deltaY) * 0.7
  ) {
    event.preventDefault();
  }
}, { passive: false });
mobileSwipeApp.addEventListener('touchend', event => {
  if (!mobileSwipeStart) return;
  const start = mobileSwipeStart;
  mobileSwipeStart = null;

  const touch = event.changedTouches[0];
  if (!touch) return;
  const deltaX = touch.clientX - start.x;
  const deltaY = touch.clientY - start.y;
  if (Math.abs(deltaX) < 60 || Math.abs(deltaY) > Math.abs(deltaX) * 0.7) return;
  if (start.pane === 'chat' && deltaX > 0) setMobilePane('channels');
  if (start.pane === 'chat' && deltaX < 0) setMobilePane('profile');
  if (start.pane === 'channels' && deltaX < 0) setMobilePane('chat');
  if (start.pane === 'profile' && deltaX > 0) setMobilePane('chat');
});
mobileSwipeApp.addEventListener('touchcancel', () => {
  mobileSwipeStart = null;
});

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
    .find(choice => choice.getAttribute('aria-hidden') !== 'true' &&
      choice.querySelector('.choice-key')?.textContent === shortcut);
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
});
// Simulace se spouští hned po otevření stránky (uvodní menu už není).
startSimulation();

// =========================================================
// PŘEDNASTAVENÁ ZPRÁVA KAMARÁDOVI
// =========================================================
document.getElementById('friendComposerSend').addEventListener('click', sendFriendPresetReply);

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
    document.querySelectorAll('.message-notification, .orientation-gate-chat')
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
