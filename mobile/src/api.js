import AsyncStorage from '@react-native-async-storage/async-storage';

// Address of the Node server (server.js at the repo root).
// On a real phone, "localhost" is the phone itself: use your computer's LAN IP,
// e.g. http://192.168.1.20:3000. It can be changed in the app's Settings screen.
const DEFAULT_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.20:3000';
const KEY = 'serverUrl';

let baseUrl = DEFAULT_URL;

export async function loadServerUrl() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) baseUrl = saved;
  } catch {}
  return baseUrl;
}

export async function setServerUrl(url) {
  baseUrl = url.trim().replace(/\/+$/, '');
  try { await AsyncStorage.setItem(KEY, baseUrl); } catch {}
}

export function getServerUrl() { return baseUrl; }

async function request(method, path, body) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  state: () => request('GET', '/api/state'),
  conversation: (id) => request('GET', `/api/conversations/${id}`),
  updateConversation: (id, patch) => request('PATCH', `/api/conversations/${id}`, patch),
  send: (id, text) => request('POST', `/api/conversations/${id}/messages`, { text }),
  updateSettings: (patch) => request('PATCH', '/api/settings', patch),
  resetSettings: () => request('POST', '/api/settings/reset'),
};
