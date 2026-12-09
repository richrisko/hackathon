'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'results.json');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 256 * 1024;
const ADMIN_SESSIONS = new Map();
const LOGIN_ATTEMPTS = new Map();

loadEnvFile();

const adminUsername = process.env.ADMIN_USERNAME;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminUsername || !adminPassword) {
  console.error('ADMIN_USERNAME and ADMIN_PASSWORD must be set.');
  process.exit(1);
}

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535.');
  process.exit(1);
}

fs.mkdirSync(DATA_DIR, { recursive: true });

function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || Object.prototype.hasOwnProperty.call(process.env, match[1])) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '');
    }
    process.env[match[1]] = value;
  }
}

function readStore() {
  if (!fs.existsSync(DATA_FILE)) return { runs: {} };
  const store = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!store || typeof store !== 'object' || !store.runs || typeof store.runs !== 'object') {
    throw new Error('The saved results file has an invalid format.');
  }
  return store;
}

let store = readStore();

function persistStore(nextStore = store) {
  const tempFile = DATA_FILE + '.tmp';
  fs.writeFileSync(tempFile, JSON.stringify(nextStore), { mode: 0o600 });
  fs.renameSync(tempFile, DATA_FILE);
}

function sendJson(response, status, value, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(value));
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  response.end(body);
}

function sendError(response, status, message) {
  sendJson(response, status, { error: message });
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        request.destroy();
      }
    });
    request.on('end', () => {
      if (!body) {
        reject(Object.assign(new Error('A JSON request body is required.'), { status: 400 }));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error('Request body must contain valid JSON.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function requireJson(request, response) {
  if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    sendError(response, 415, 'Content-Type must be application/json.');
    return false;
  }
  return true;
}

function getAdminSession(request) {
  const cookie = request.headers.cookie || '';
  const tokenMatch = cookie.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/);
  if (!tokenMatch) return false;
  const session = ADMIN_SESSIONS.get(tokenMatch[1]);
  if (!session) return false;
  if (session.expiresAt <= Date.now()) {
    ADMIN_SESSIONS.delete(tokenMatch[1]);
    return false;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return true;
}

function constantTimeEqual(left, right) {
  const leftHash = crypto.createHash('sha256').update(left).digest();
  const rightHash = crypto.createHash('sha256').update(right).digest();
  return crypto.timingSafeEqual(leftHash, rightHash) && left.length === right.length;
}

function cleanString(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function normalizeRun(input, previous) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      typeof input.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.id)) {
    throw Object.assign(new Error('Invalid participant session.'), { status: 400 });
  }

  const phaseAnswers = {};
  if (input.phaseAnswers && typeof input.phaseAnswers === 'object' && !Array.isArray(input.phaseAnswers)) {
    for (let phase = 1; phase <= 17; phase++) {
      const answer = input.phaseAnswers[phase];
      if (!answer || !['good', 'meh', 'bad'].includes(answer.quality)) continue;
      const choiceText = cleanString(answer.choiceText, 500);
      if (!choiceText) continue;
      phaseAnswers[phase] = {
        quality: answer.quality,
        choiceText,
        answeredAt: Number.isFinite(answer.answeredAt) ? answer.answeredAt : Date.now()
      };
    }
  }

  const sideAnswers = Array.isArray(input.sideAnswers)
    ? input.sideAnswers.slice(-20).map(answer => ({
      prompt: cleanString(answer?.prompt, 300),
      choiceText: cleanString(answer?.choiceText, 500),
      safe: answer?.safe === true,
      answeredAt: Number.isFinite(answer?.answeredAt) ? answer.answeredAt : Date.now()
    })).filter(answer => answer.prompt && answer.choiceText)
    : [];
  const events = Array.isArray(input.events)
    ? input.events.slice(0, 100).map(event => ({
      text: cleanString(event?.text, 200),
      type: ['info', 'warn', 'ok'].includes(event?.type) ? event.type : 'info',
      ts: Number.isFinite(event?.ts) ? event.ts : Date.now()
    })).filter(event => event.text)
    : [];
  const badges = Array.isArray(input.badges)
    ? [...new Set(input.badges.filter(item => typeof item === 'string').map(item => cleanString(item, 60)).filter(Boolean))].slice(0, 40)
    : [];
  const leakedItems = Array.isArray(input.leakedItems)
    ? [...new Set(input.leakedItems.filter(item => typeof item === 'string').map(item => cleanString(item, 100)).filter(Boolean))].slice(0, 20)
    : [];

  return {
    id: input.id,
    label: `Účastník-${input.id.slice(0, 4).toUpperCase()}`,
    safety: Number.isFinite(input.safety) ? Math.max(0, Math.min(100, Math.round(input.safety))) : 100,
    clickedPhishing: Boolean(previous?.clickedPhishing || input.clickedPhishing),
    blockedPredator: Boolean(previous?.blockedPredator || input.blockedPredator),
    finished: Boolean(previous?.finished || input.finished),
    phaseResults: Object.fromEntries(Object.entries(phaseAnswers).map(([phase, answer]) => [phase, answer.quality])),
    phaseAnswers: { ...previous?.phaseAnswers, ...phaseAnswers },
    sideAnswers,
    badges,
    leakedItems,
    events,
    startedAt: previous?.startedAt || (Number.isFinite(input.startedAt) ? input.startedAt : Date.now()),
    updatedAt: Date.now()
  };
}

function getLoginAttempt(ip) {
  const now = Date.now();
  const current = LOGIN_ATTEMPTS.get(ip);
  if (!current || current.resetAt <= now) {
    const fresh = { count: 0, resetAt: now + 15 * 60 * 1000 };
    LOGIN_ATTEMPTS.set(ip, fresh);
    return fresh;
  }
  return current;
}

const PUBLIC_ROOT_FILES = new Set([
  '/index.html',
  '/discord.html',
  '/admin.html',
  '/admin.css',
  '/admin.js',
  '/base.css',
  '/layout.css',
  '/chat.css',
  '/dashboard.css',
  '/dashboard.css',
  '/future.css',
  '/reporting.js',
  '/scenario.js',
  '/state.js',
  '/engine.js',
  '/events.js',
  '/shadowking.png',
  '/Quizvy.png',
  '/styles.css',
  '/bed.js',
  '/chest.js',
  '/compass.js',
  '/constants.js',
  '/dirtBlock.js',
  '/entities.js',
  '/grassBlock.js',
  '/images.js',
  '/render.js',
  '/shears.js',
  '/stoneBlock.js',
  '/sword.js',
  '/ui.js',
  '/wool.js',
  '/world.js',
  '/VoiceMessage.ogg'
]);

function serveStatic(request, response, pathname) {
  const requestedPath = pathname === '/'
    ? '/index.html'
    : pathname === '/discord'
      ? '/discord.html'
      : pathname === '/admin'
        ? '/admin.html'
        : pathname;
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestedPath);
  } catch {
    sendError(response, 400, 'Invalid URL path.');
    return;
  }

  const isPublicPage = PUBLIC_ROOT_FILES.has(decodedPath);
  const isPublicAsset = ['/css/', '/js/', '/profilovky/', '/images/'].some(prefix => decodedPath.startsWith(prefix));
  if ((!isPublicPage && !isPublicAsset) || decodedPath.split(/[\\/]/).some(part => part.startsWith('.'))) {
    sendError(response, 404, 'Not found.');
    return;
  }

  const filePath = path.resolve(ROOT, '.' + decodedPath);
  if (!filePath.startsWith(ROOT + path.sep)) {
    sendError(response, 404, 'Not found.');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    sendError(response, 404, 'Not found.');
    return;
  }
  if (!stat.isFile()) {
    sendError(response, 404, 'Not found.');
    return;
  }

  const extension = path.extname(filePath).toLowerCase();
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.png': 'image/png',
    '.ogg': 'audio/ogg',
    '.svg': 'image/svg+xml'
  };
  response.writeHead(200, {
    'Content-Type': contentTypes[extension] || 'application/octet-stream',
    'Content-Length': stat.size,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
}

async function handleRequest(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const pathname = url.pathname;
  const method = request.method || 'GET';

  if (pathname === '/api/run' && method === 'POST') {
    if (!requireJson(request, response)) return;
    const input = await readJson(request);
    const previous = input && typeof input.id === 'string' ? store.runs[input.id] : undefined;
    const run = normalizeRun(input, previous);
    store.runs[run.id] = run;
    persistStore();
    sendJson(response, 202, { saved: true });
    return;
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!requireJson(request, response)) return;
    const attempt = getLoginAttempt(request.socket.remoteAddress || 'unknown');
    if (attempt.count >= 5) {
      sendError(response, 429, 'Too many login attempts. Try again in 15 minutes.');
      return;
    }
    const input = await readJson(request);
    const username = typeof input?.username === 'string' ? input.username : '';
    const password = typeof input?.password === 'string' ? input.password : '';
    if (username.length > 128 || password.length > 1024 ||
        !constantTimeEqual(username, adminUsername) || !constantTimeEqual(password, adminPassword)) {
      attempt.count++;
      sendError(response, 401, 'Incorrect username or password.');
      return;
    }
    LOGIN_ATTEMPTS.delete(request.socket.remoteAddress || 'unknown');
    const token = crypto.randomBytes(32).toString('hex');
    ADMIN_SESSIONS.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    sendJson(response, 200, { authenticated: true }, {
      'Set-Cookie': `admin_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
    });
    return;
  }

  if (pathname.startsWith('/api/admin/')) {
    if (!getAdminSession(request)) {
      sendError(response, 401, 'Sign in to access the presenter dashboard.');
      return;
    }

    if (pathname === '/api/admin/session' && method === 'GET') {
      sendJson(response, 200, { authenticated: true });
      return;
    }
    if (pathname === '/api/admin/data' && method === 'GET') {
      const runs = Object.values(store.runs).sort((a, b) => b.updatedAt - a.updatedAt);
      sendJson(response, 200, { runs, total: runs.length });
      return;
    }
    if (pathname === '/api/admin/reset' && method === 'POST') {
      if (!requireJson(request, response)) return;
      await readJson(request);
      const emptyStore = { runs: {} };
      persistStore(emptyStore);
      store = emptyStore;
      sendJson(response, 200, { cleared: true });
      return;
    }
    if (pathname === '/api/admin/logout' && method === 'POST') {
      if (!requireJson(request, response)) return;
      await readJson(request);
      const cookie = request.headers.cookie || '';
      const tokenMatch = cookie.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/);
      if (tokenMatch) ADMIN_SESSIONS.delete(tokenMatch[1]);
      sendJson(response, 200, { authenticated: false }, {
        'Set-Cookie': 'admin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'
      });
      return;
    }
    sendError(response, 404, 'Not found.');
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    sendError(response, 405, 'Method not allowed.');
    return;
  }
  serveStatic(request, response, pathname);
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    if (response.headersSent || response.destroyed) return;
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status === 500) console.error('Request failed:', error);
    sendError(response, status, status === 500 ? 'The server could not complete the request.' : error.message);
  });
});

server.listen(port, host, () => {
  console.log(`Quizvy is running at http://localhost:${port}`);
  console.log(`Presenter dashboard: http://localhost:${port}/admin`);
  console.log(`Listening on ${host}:${port}`);
});
