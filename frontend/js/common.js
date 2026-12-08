// Utilidades compartidas: sesión, llamadas al API, avisos y modo offline.
// Todas las rutas son relativas para funcionar bajo /platinum/ y /platinum-test/.
const TOKEN_KEY = 'platinum.token';
const USER_KEY = 'platinum.user';

const Session = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  get user() {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  },
  save({ token, user }) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  setUser(user) { localStorage.setItem(USER_KEY, JSON.stringify(user)); },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  get isAdmin() { return this.user?.role === 'SUPERADMIN'; },
};

class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || `Error ${status}`);
    this.status = status;
    this.fields = body?.fields || {};
  }
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (Session.token) headers.Authorization = `Bearer ${Session.token}`;
  let res;
  try {
    res = await fetch(`api/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, { message: navigator.onLine ? 'No se pudo conectar con el servidor' : 'Estás sin conexión' });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && Session.token) {
    Session.clear();
    location.href = 'login.html?expired=1';
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

function toast(message, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 3500);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Muestra los errores de validación del backend junto a cada campo. */
function showFieldErrors(form, err) {
  form.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
  Object.entries(err.fields || {}).forEach(([name, msg]) => {
    const slot = form.querySelector(`[data-err="${name}"]`);
    if (slot) slot.textContent = msg;
  });
}

// ---------- PWA: modo offline e instalación ----------
function updateOnlineState() {
  let banner = document.getElementById('offline-banner');
  if (!navigator.onLine) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'offline-banner';
      banner.className = 'offline-banner';
      banner.setAttribute('role', 'status');
      banner.textContent = 'Sin conexión: ves la última guía guardada y no se guardan cambios';
      document.body.append(banner);
    }
  } else if (banner) {
    banner.remove();
    toast('Conexión recuperada');
  }
  document.documentElement.classList.toggle('is-offline', !navigator.onLine);
}
window.addEventListener('online', updateOnlineState);
window.addEventListener('offline', updateOnlineState);
document.addEventListener('DOMContentLoaded', updateOnlineState);

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  document.querySelectorAll('[data-install]').forEach((b) => (b.hidden = false));
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-install]') || !installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  document.querySelectorAll('[data-install]').forEach((b) => (b.hidden = true));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
