// Minimal chat-app server: no dependencies, only Node's built-in modules.
// Serves the JSON API used by the mobile app (./mobile) under /api.
// State (conversations, messages, settings) is persisted to ./data/db.json.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const DEFAULT_SETTINGS = {
  followSystem: false,
  darkMode: false,
  palette: 'Beeper',
  bubbleStyle: 'Default',
  wallpaper: 'None',
  avatarShape: 'Circle',
  preferences: {
    readingExperience: 'Pro',
    showNetworkIcons: true,
    colorizeNetworkIcons: true,
    dontSendReadReceipts: false,
    showTyping: true,
    muteInAppSounds: false,
    immediateReplyExit: false,
    useSystemFont: false,
    showDeletedMessages: true,
    twoPaneLayout: true,
    quickConversationSwitcher: false,
    dmsOnlyInUnanswered: false,
    readOnArchive: false,
    archiveOnReminder: false,
    notifyOnMessageRequest: true,
    reactionNotificationsDMs: true,
    reactionNotificationsGroups: true,
    autoCopyOtpCodes: true,
    autoDownload: true,
    autoDownloadOnWifi: true,
    alwaysAutoDownloadInApp: true,
    saveCameraPhotos: true,
    dataSaving: false,
    pauseBackgroundAudio: false,
  },
};

const SEED_CONVERSATIONS = [
  { name: 'Alessia', network: 'WhatsApp', color: '#e879a6', archived: false, pinned: false,
    messages: [{ from: 'them', text: 'Bahhhhh jvois pas à ki d\'autre je pourrais le dire et puis t dans ça' }] },
  { name: 'Noé Levrard-Soury', network: 'Google Messages', color: '#7c5cff', archived: false, pinned: false,
    messages: [{ from: 'them', text: 'Et ba vous déciderai ensemble qui fait quoi' }] },
  { name: 'Chaîne d’une Mizi', network: 'WhatsApp', color: '#c08457', archived: false, pinned: false, muted: true,
    messages: [{ from: 'them', text: 'Vidéo envoyée' }] },
  { name: 'Polybuzz et c.ai', network: 'Discord', color: '#2b2d31', archived: false, pinned: false,
    messages: [{ from: 'them', text: 'Preston : Cv cv' }] },
  { name: 'Jules Esteban Maxence Desvaux', network: 'WhatsApp', color: '#4b5563', archived: false, pinned: false,
    messages: [{ from: 'them', text: 'Julessssssss' }] },
  { name: 'Hey! How do you like the new theme?', network: 'Beeper', color: '#ff7a1a', archived: false, pinned: true,
    messages: [
      { from: 'them', text: 'Hey! How do you like the new theme?' },
      { from: 'me', text: 'It looks amazing! 🎨' },
    ] },
];

const AUTO_REPLIES = ['Haha nice 😄', 'Ok, je regarde ça !', 'Ça marche 👍', 'Tu me dis quand tu es dispo ?'];

// ---------- persistence ----------

let db = null;

function now() { return Date.now(); }

function newId(prefix) { return `${prefix}_${crypto.randomBytes(6).toString('hex')}`; }

function seed() {
  const t = now();
  const conversations = SEED_CONVERSATIONS.map((c, i) => {
    const messages = c.messages.map((m, j) => ({
      id: newId('m'), from: m.from, text: m.text, createdAt: t - (100 - i * 10 - j) * 60000,
    }));
    return {
      id: newId('c'), name: c.name, network: c.network, color: c.color,
      archived: c.archived, pinned: c.pinned, muted: !!c.muted,
      unread: m0Unread(messages), messages,
    };
  });
  return { settings: structuredClone(DEFAULT_SETTINGS), conversations };
}

function m0Unread(messages) {
  return messages.filter((m) => m.from === 'them').length > 0 && messages[messages.length - 1].from === 'them' ? 1 : 0;
}

function load() {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    db = seed();
    save();
  }
  // Fill in settings keys added since the file was written.
  db.settings = { ...DEFAULT_SETTINGS, ...db.settings,
    preferences: { ...DEFAULT_SETTINGS.preferences, ...(db.settings && db.settings.preferences) } };
}

function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

// ---------- helpers ----------

function summary(c) {
  const last = c.messages[c.messages.length - 1];
  return {
    id: c.id, name: c.name, network: c.network, color: c.color,
    archived: c.archived, pinned: c.pinned, muted: c.muted, unread: c.unread,
    lastMessage: last ? { text: last.text, from: last.from, createdAt: last.createdAt } : null,
    updatedAt: last ? last.createdAt : 0,
  };
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(data) });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

// ---------- API ----------

const SETTING_KEYS = ['followSystem', 'darkMode', 'palette', 'bubbleStyle', 'wallpaper', 'avatarShape'];
const PALETTES = ['Beeper', 'Ocean', 'Forest', 'Sunset', 'Mono'];
const BUBBLES = ['Default', 'Rounded', 'Sharp'];
const WALLPAPERS = ['None', 'Dots', 'Waves', 'Gradient'];
const AVATARS = ['Circle', 'Rounded square'];

function validateSettingPatch(patch) {
  const out = {};
  for (const key of SETTING_KEYS) {
    if (!(key in patch)) continue;
    const v = patch[key];
    if (key === 'followSystem' || key === 'darkMode') {
      if (typeof v !== 'boolean') throw httpError(400, `${key} must be a boolean`);
    } else {
      const allowed = { palette: PALETTES, bubbleStyle: BUBBLES, wallpaper: WALLPAPERS, avatarShape: AVATARS }[key];
      if (!allowed.includes(v)) throw httpError(400, `${key} must be one of ${allowed.join(', ')}`);
    }
    out[key] = v;
  }
  if (patch.preferences && typeof patch.preferences === 'object') {
    out.preferences = {};
    for (const [k, v] of Object.entries(patch.preferences)) {
      if (!(k in DEFAULT_SETTINGS.preferences)) continue;
      const def = DEFAULT_SETTINGS.preferences[k];
      if (typeof v !== typeof def) throw httpError(400, `preferences.${k} has the wrong type`);
      out.preferences[k] = v;
    }
  }
  return out;
}

function httpError(status, message) { return Object.assign(new Error(message), { status }); }

function findConversation(id) {
  const c = db.conversations.find((x) => x.id === id);
  if (!c) throw httpError(404, 'Conversation not found');
  return c;
}

async function handleApi(req, res, pathname) {
  const method = req.method;
  const parts = pathname.split('/').filter(Boolean); // ['api', ...]

  if (method === 'GET' && pathname === '/api/state') {
    const conversations = db.conversations.map(summary).sort((a, b) =>
      (b.pinned - a.pinned) || (b.updatedAt - a.updatedAt));
    return sendJson(res, 200, { settings: db.settings, conversations });
  }

  if (method === 'GET' && pathname === '/api/settings') {
    return sendJson(res, 200, db.settings);
  }

  if (method === 'PATCH' && pathname === '/api/settings') {
    const body = await readBody(req);
    const patch = validateSettingPatch(body);
    db.settings = {
      ...db.settings, ...patch,
      preferences: { ...db.settings.preferences, ...(patch.preferences || {}) },
    };
    save();
    return sendJson(res, 200, db.settings);
  }

  if (method === 'POST' && pathname === '/api/settings/reset') {
    db.settings = structuredClone(DEFAULT_SETTINGS);
    save();
    return sendJson(res, 200, db.settings);
  }

  if (parts[1] === 'conversations' && parts[2]) {
    const c = findConversation(parts[2]);

    if (method === 'GET' && parts.length === 3) {
      return sendJson(res, 200, { ...summary(c), messages: c.messages });
    }

    if (method === 'PATCH' && parts.length === 3) {
      const body = await readBody(req);
      for (const key of ['archived', 'pinned', 'muted']) {
        if (key in body) {
          if (typeof body[key] !== 'boolean') throw httpError(400, `${key} must be a boolean`);
          c[key] = body[key];
        }
      }
      if (body.read === true) c.unread = 0;
      save();
      return sendJson(res, 200, summary(c));
    }

    if (method === 'POST' && parts[3] === 'messages' && parts.length === 4) {
      const body = await readBody(req);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) throw httpError(400, 'Message text is required');
      if (text.length > 4000) throw httpError(400, 'Message too long');
      const msg = { id: newId('m'), from: 'me', text, createdAt: now() };
      c.messages.push(msg);
      save();
      sendJson(res, 201, msg);
      // Simulated reply from the other side, so the chat feels alive.
      setTimeout(() => {
        const reply = { id: newId('m'), from: 'them', text: AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)], createdAt: now() };
        c.messages.push(reply);
        c.unread += 1;
        save();
      }, 1500 + Math.random() * 1500);
      return;
    }
  }

  throw httpError(404, 'Not found');
}

// ---------- server ----------

load();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
    } else if (req.method === 'GET' && pathname === '/') {
      sendJson(res, 200, { name: 'DumbHabit server', ok: true });
    } else {
      throw httpError(404, 'Not found');
    }
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) sendJson(res, status, { error: status === 500 ? 'Internal server error' : err.message });
  }
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => console.log(`DumbHabit running on http://localhost:${PORT}`));
}

module.exports = { server, validateSettingPatch, DEFAULT_SETTINGS };
