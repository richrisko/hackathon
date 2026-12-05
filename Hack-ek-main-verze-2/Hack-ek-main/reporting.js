// Anonymous, per-attempt reporting to the local Node server.
const sessionBytes = crypto.getRandomValues(new Uint8Array(16));
sessionBytes[6] = (sessionBytes[6] & 0x0f) | 0x40;
sessionBytes[8] = (sessionBytes[8] & 0x3f) | 0x80;
const sessionHex = Array.from(sessionBytes, byte => byte.toString(16).padStart(2, '0')).join('');
const deviceUid = `${sessionHex.slice(0, 8)}-${sessionHex.slice(8, 12)}-${sessionHex.slice(12, 16)}-${sessionHex.slice(16, 20)}-${sessionHex.slice(20)}`;
const shortLabel = 'Účastník-' + deviceUid.slice(0, 4).toUpperCase();
const currentRunRecord = {
  id: deviceUid,
  label: shortLabel,
  safety: 100,
  clickedPhishing: false,
  blockedPredator: false,
  finished: false,
  phaseResults: {},
  phaseAnswers: {},
  sideAnswers: [],
  badges: [],
  events: [],
  startedAt: Date.now(),
  updatedAt: Date.now()
};

let syncQueue = Promise.resolve();
const syncDot = document.getElementById('syncStatusDot');

function setSyncStatus(online, message) {
  syncDot.classList.toggle('live', online);
  syncDot.classList.toggle('offline', !online);
  syncDot.title = message;
}

function pushRunToServer() {
  currentRunRecord.updatedAt = Date.now();
  const snapshot = JSON.parse(JSON.stringify(currentRunRecord));
  syncQueue = syncQueue.then(async () => {
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot)
    });
    if (!response.ok) {
      throw new Error(`Uložení výsledků selhalo (${response.status}).`);
    }
    setSyncStatus(true, 'Výsledky se bezpečně ukládají na server.');
  }).catch(error => {
    setSyncStatus(false, 'Výsledky se nepodařilo odeslat. Zkontroluj připojení.');
    console.error('Reporting sync failed:', error);
  });
}

function logClassEvent(text, type = 'info') {
  currentRunRecord.events.unshift({ text, type, ts: Date.now() });
  currentRunRecord.events = currentRunRecord.events.slice(0, 100);
  pushRunToServer();
}

setSyncStatus(false, 'Připojuji k serveru…');
