// =========================================================
// 6. EVENT LISTENERS & INICIALIZACE
// =========================================================
let profileInspected = false;
document.getElementById('btnInspectProfile').addEventListener('click', () => {
  if (profileInspected || isActionOnCooldown()) return;
  profileInspected = true;
  const btn = document.getElementById('btnInspectProfile');
  btn.disabled = true;
  btn.innerHTML = `${uiIcon('checkCircle')}<span>Profil prověřen</span>`;

  document.getElementById('accountAgeText').innerHTML =
    `<strong class="account-age-warning">${uiIcon('alertTriangle')}Založeno před 14 dny!</strong> (Podezřele nový účet, přestože tvrdí, že je zkušený hráč)`;
  addBadge('Profilový detektiv');
  logClassEvent('Odhalil podezřele nový účet ShadowKinga (14 dní)', 'ok');
  showStructuredFeedback({
    type: 'good',
    title: `${uiIcon('search')}Odhalen podezřelý profil (Red Flag)`,
    delta: 0,
    reason: 'Účet byl založen teprve před 14 dny, přestože uživatel tvrdí, že je zkušený hráč.',
    rule: 'Predátoři si zakládají nové účty pokaždé, když jim ten starý zablokují — vždy kontroluj datum založení profilu.'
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

document.getElementById('tabCertView').addEventListener('click', () => setEndModalTab('cert'));
document.getElementById('tabDossierView').addEventListener('click', () => setEndModalTab('dossier'));
document.getElementById('tabWhatIfView').addEventListener('click', () => setEndModalTab('whatif'));
document.getElementById('btnEndNext').addEventListener('click', () => {
  if (document.getElementById('tabCertView').classList.contains('active')) {
    setEndModalTab('dossier');
  } else if (document.getElementById('tabDossierView').classList.contains('active')) {
    setEndModalTab('whatif');
  }
});
document.getElementById('certNameInput').addEventListener('input', () => {
  if (document.getElementById('dossierPanelView').style.display !== 'none') {
    renderAttackerDossier();
  }
});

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

document.getElementById('btnStartGame').addEventListener('click', startSimulation);
document.getElementById('btnOpenGuide').addEventListener('click', () => {
  document.getElementById('guideModal').classList.add('open');
});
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
if (document.referrer && !document.referrer.endsWith('discord.html')) {
  startSimulation();
}
