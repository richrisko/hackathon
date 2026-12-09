'use strict';

const loginView = document.getElementById('loginView');
const dashboardView = document.getElementById('dashboardView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const dashboardError = document.getElementById('dashboardError');
const runsTable = document.getElementById('runsTable');
const serverOnlyNotice = document.getElementById('serverOnlyNotice');
const themeToggle = document.getElementById('themeToggle');
const THEME_STORAGE_KEY = 'quizvy-presenter-theme';
const openDetails = new Set();
let refreshTimer;

function applyTheme(theme, save = true) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  themeToggle.textContent = isDark ? '☀️ Světlý režim' : '🌙 Noční režim';
  themeToggle.setAttribute('aria-label', isDark ? 'Přepnout na světlý režim' : 'Přepnout na noční režim');
  themeToggle.setAttribute('aria-pressed', String(isDark));
  if (!save) return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch (error) {
    console.warn('Could not save presenter theme preference:', error);
  }
}

let savedTheme = 'light';
try {
  savedTheme = localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
} catch (error) {
  console.warn('Could not load presenter theme preference:', error);
}
applyTheme(savedTheme, false);
themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: options.body ? { 'Content-Type': 'application/json' } : {},
    ...options
  });
  const body = await response.text();
  let data;
  try {
    data = body ? JSON.parse(body) : null;
  } catch {
    data = null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    const hint = response.status === 404
      ? ' Aktuální host pravděpodobně servíruje jen statické soubory. Nasazení Node.js backendu je připravené v render.yaml; otevřete /admin na adrese služby Render.'
      : ' Ověřte, že aplikace běží na Node.js serveru a že je dostupné její API.';
    const error = new Error(
      `Server vrátil prázdnou nebo neplatnou odpověď (HTTP ${response.status}). ` +
      hint
    );
    error.status = response.status;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(data.error || `Požadavek selhal (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function showLogin() {
  clearInterval(refreshTimer);
  dashboardView.hidden = true;
  loginView.hidden = false;
}

function showDashboard() {
  loginView.hidden = true;
  dashboardView.hidden = false;
  refreshDashboard();
  clearInterval(refreshTimer);
  refreshTimer = setInterval(refreshDashboard, 5000);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderChart(runs) {
  const chart = document.getElementById('phaseChart');
  chart.replaceChildren();
  for (let phase = 1; phase <= 17; phase++) {
    const answers = runs.map(run => run.phaseAnswers?.[phase]).filter(Boolean);
    const safe = answers.filter(answer => answer.quality === 'good').length;
    const risk = answers.length - safe;
    const total = answers.length;
    const column = makeElement('div', 'phase-column');
    column.title = `Fáze ${phase}: ${safe} bezpečných, ${risk} nejistých nebo rizikových`;
    column.appendChild(makeElement('span', 'phase-count', total ? `${safe}/${total}` : '—'));
    const stack = makeElement('div', 'phase-stack');
    if (total) {
      const riskyBar = makeElement('div', 'phase-risk');
      riskyBar.style.height = `${risk / total * 100}%`;
      const safeBar = makeElement('div', 'phase-safe');
      safeBar.style.height = `${safe / total * 100}%`;
      stack.append(riskyBar, safeBar);
    }
    column.append(stack, makeElement('span', 'phase-label', `F${phase}`));
    chart.appendChild(column);
  }
}

function renderAnswers(run) {
  const list = makeElement('div', 'answer-list');
  for (let phase = 1; phase <= 17; phase++) {
    const answer = run.phaseAnswers?.[phase];
    if (!answer) continue;
    const entry = makeElement('div', 'answer-entry');
    const meta = makeElement('div', 'answer-meta');
    meta.append(
      makeElement('span', '', `FÁZE ${phase}`),
      makeElement('span', `answer-quality ${answer.quality}`, {
        good: 'BEZPEČNÁ',
        meh: 'NEJISTÁ',
        bad: 'RIZIKOVÁ'
      }[answer.quality] || answer.quality)
    );
    entry.append(meta, makeElement('p', 'answer-text', answer.choiceText));
    list.appendChild(entry);
  }
  for (const answer of run.sideAnswers || []) {
    const entry = makeElement('div', 'answer-entry side-answer');
    const meta = makeElement('div', 'answer-meta');
    meta.append(
      makeElement('span', '', answer.prompt),
      makeElement('span', `answer-quality ${answer.safe ? 'good' : 'meh'}`, answer.safe ? 'BEZPEČNÁ' : 'RIZIKOVÁ')
    );
    entry.append(meta, makeElement('p', 'answer-text', answer.choiceText));
    list.appendChild(entry);
  }
  if ((run.leakedItems || []).length || (run.badges || []).length) {
    const summary = makeElement('div', 'answer-entry side-answer');
    const parts = [];
    if (run.leakedItems?.length) parts.push(`Odhalené údaje: ${run.leakedItems.join(', ')}`);
    if (run.badges?.length) parts.push(`Odznaky: ${run.badges.join(', ')}`);
    summary.appendChild(makeElement('p', 'answer-text', parts.join(' · ')));
    list.appendChild(summary);
  }
  if (!list.childElementCount) {
    list.appendChild(makeElement('p', 'empty-state', 'Zatím nebyla odeslána žádná odpověď.'));
  }
  return list;
}

function renderRuns(runs) {
  runsTable.replaceChildren();
  document.getElementById('emptyState').hidden = runs.length > 0;
  for (const run of runs) {
    const answersCount = Object.keys(run.phaseAnswers || {}).length;
    const row = document.createElement('tr');
    const participant = makeElement('td');
    participant.append(
      makeElement('span', 'participant', run.label),
      makeElement('span', 'subtle', `Zahájeno ${formatTime(run.startedAt)}`)
    );
    const score = makeElement('td');
    score.appendChild(makeElement('span', 'score', `${run.safety}%`));
    const progress = makeElement('td', '', `${answersCount} / 17 fází`);
    const phishing = makeElement('td');
    phishing.appendChild(makeElement('span', `pill${run.clickedPhishing ? ' risk' : ''}`, run.clickedPhishing ? 'Otevřel' : 'Neotevřel'));
    const status = makeElement('td');
    status.appendChild(makeElement('span', `pill${run.finished ? '' : ' risk'}`, run.finished ? 'Dokončeno' : 'Probíhá'));
    const detailsCell = makeElement('td');
    const detailsButton = makeElement('button', 'detail-button', openDetails.has(run.id) ? 'Skrýt odpovědi' : 'Zobrazit odpovědi');
    detailsButton.type = 'button';
    detailsButton.addEventListener('click', () => {
      if (openDetails.has(run.id)) openDetails.delete(run.id);
      else openDetails.add(run.id);
      renderRuns(runs);
    });
    detailsCell.appendChild(detailsButton);
    row.append(participant, score, progress, phishing, status, detailsCell);
    runsTable.appendChild(row);
    if (openDetails.has(run.id)) {
      const detailRow = document.createElement('tr');
      detailRow.className = 'detail-row';
      const detailCell = document.createElement('td');
      detailCell.colSpan = 6;
      detailCell.appendChild(renderAnswers(run));
      detailRow.appendChild(detailCell);
      runsTable.appendChild(detailRow);
    }
  }
}

function renderEvents(runs) {
  const eventList = document.getElementById('eventList');
  eventList.replaceChildren();
  const events = runs.flatMap(run => (run.events || []).map(event => ({ ...event, label: run.label })))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 30);
  if (!events.length) {
    eventList.appendChild(makeElement('p', 'empty-state', 'Zatím nejsou zaznamenané žádné události.'));
    return;
  }
  for (const event of events) {
    const entry = makeElement('div', 'event-entry');
    entry.appendChild(makeElement('span', 'event-time', formatTime(event.ts)));
    const message = makeElement('p');
    message.append(makeElement('strong', '', event.label + ' · '), document.createTextNode(event.text));
    entry.appendChild(message);
    eventList.appendChild(entry);
  }
}

function formatTime(timestamp) {
  if (!Number.isFinite(timestamp)) return '—';
  return new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'short', timeStyle: 'short' }).format(timestamp);
}

async function refreshDashboard() {
  try {
    const data = await api('/api/admin/data');
    const runs = data.runs;
    const total = runs.length;
    document.getElementById('totalRuns').textContent = total;
    document.getElementById('averageSafety').textContent = total
      ? `${Math.round(runs.reduce((sum, run) => sum + run.safety, 0) / total)}%`
      : '—';
    document.getElementById('phishingCount').textContent = runs.filter(run => run.clickedPhishing).length;
    document.getElementById('blockedCount').textContent = runs.filter(run => run.blockedPredator).length;
    renderChart(runs);
    renderRuns(runs);
    renderEvents(runs);
    dashboardError.textContent = '';
  } catch (error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    dashboardError.textContent = error.message;
    console.error('Could not load presenter results:', error);
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.textContent = '';
  const formData = new FormData(loginForm);
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username: formData.get('username'),
        password: formData.get('password')
      })
    });
    loginForm.reset();
    showDashboard();
  } catch (error) {
    loginError.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('logoutButton').addEventListener('click', async () => {
  try {
    await api('/api/admin/logout', { method: 'POST', body: '{}' });
    showLogin();
  } catch (error) {
    dashboardError.textContent = error.message;
  }
});

document.getElementById('resetButton').addEventListener('click', async () => {
  if (!window.confirm('Opravdu chcete trvale vymazat všechny anonymní výsledky uložené na serveru?')) return;
  const resetButton = document.getElementById('resetButton');
  resetButton.disabled = true;
  try {
    const result = await api('/api/admin/reset', { method: 'POST', body: '{}' });
    if (result.cleared !== true) throw new Error('Server nepotvrdil vymazání výsledků.');
    openDetails.clear();
    await refreshDashboard();
  } catch (error) {
    dashboardError.textContent = error.message;
  } finally {
    resetButton.disabled = false;
  }
});

if (window.location.protocol === 'file:') {
  loginForm.hidden = true;
  document.querySelector('.privacy-note').hidden = true;
  serverOnlyNotice.hidden = false;
  serverOnlyNotice.append(
    'Přehled čte a maže výsledky uložené na serveru, proto jej nelze otevřít jako lokální soubor. Spusť aplikaci a otevři '
  );
  const serverLink = document.createElement('a');
  serverLink.href = 'http://localhost:3000/admin';
  serverLink.textContent = 'http://localhost:3000/admin';
  serverOnlyNotice.append(serverLink, '.');
} else {
  api('/api/admin/session')
    .then(showDashboard)
    .catch(error => {
      if (error.status !== 401) {
        loginError.textContent = error.message;
        console.error('Could not verify presenter session:', error);
      }
      showLogin();
    });
}
