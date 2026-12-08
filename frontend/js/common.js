// Utilidades compartidas: sesión, API, iconos, componentes y modo offline.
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
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (Session.token) headers.Authorization = `Bearer ${Session.token}`;
  let res;
  try {
    res = await fetch(`api/${path}`, {
      method, headers, body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { message: navigator.onLine ? 'No se pudo conectar con el servidor' : 'Sin conexión' });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && Session.token) {
    Session.clear();
    location.href = `login.html?expired=1&next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}`;
  }
  if (res.status === 413) throw new ApiError(413, { message: 'El archivo es demasiado grande (máximo 4 MB)' });
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// ---------- Iconos (trazos simples, 24x24) ----------
const ICON_PATHS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  message: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  thumb: '<path d="M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 18.5 21H7V10l4-8a3.1 3.1 0 0 1 4 3.9Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
function icon(name, cls = 'icon') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

// ---------- Utilidades ----------
function toast(message, type = 'ok') {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 3200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function timeAgo(iso) {
  const secs = (new Date(iso) - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) {
    if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
  }
  return 'ahora';
}

const GRADE_LABEL = { PLATINUM: 'Platino', GOLD: 'Oro', SILVER: 'Plata', BRONZE: 'Bronce' };

/** Muestra los errores de validación del backend junto a cada campo. */
function showFieldErrors(form, err) {
  form.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
  Object.entries(err?.fields || {}).forEach(([name, msg]) => {
    const slot = form.querySelector(`[data-err="${name}"]`);
    if (slot) slot.textContent = msg;
  });
}

// ---------- Encabezado común ----------
function renderTopbar(target) {
  const user = Session.user;
  const right = user
    ? `${Session.isAdmin ? '<a class="nav-link hide-sm" href="admin.html">Administración</a>' : ''}
       <button class="nav-link" data-install hidden style="border:0;background:none;cursor:pointer">Instalar app</button>
       <button class="user-chip" id="account-btn" aria-label="Cuenta">
         <span class="avatar" style="width:24px;height:24px;font-size:11px">${escapeHtml(user.username.slice(0, 2))}</span>
         ${escapeHtml(user.username)}
       </button>`
    : `<button class="nav-link" data-install hidden style="border:0;background:none;cursor:pointer">Instalar app</button>
       <a class="nav-link" href="login.html">Iniciar sesión</a>
       <a class="btn btn-primary btn-sm" href="login.html?tab=register">Crear cuenta</a>`;
  target.innerHTML = `<div class="container topbar-inner">
      <a class="brand" href="./"><span class="brand-mark"></span>VI Platinum</a>
      <nav class="nav">${right}</nav>
    </div>`;
  if (installPrompt) target.querySelectorAll('[data-install]').forEach((b) => (b.hidden = false));
}

// ---------- Select personalizado ----------
// Envuelve un <select> nativo: el nativo sigue siendo la fuente de verdad (value + evento change).
function enhanceSelects(root = document) {
  root.querySelectorAll('select:not([data-enhanced])').forEach((native) => {
    native.dataset.enhanced = '1';
    native.tabIndex = -1;
    native.setAttribute('aria-hidden', 'true');
    const wrap = document.createElement('div');
    wrap.className = 'select';
    native.replaceWith(wrap);
    const id = native.id || `sel-${Math.random().toString(36).slice(2, 8)}`;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    // El nativo conserva su id (lo usa el código); la etiqueta apunta al botón visible
    trigger.id = `${id}-trigger`;
    document.querySelectorAll(`label[for="${id}"]`).forEach((l) => (l.htmlFor = trigger.id));
    const label = native.getAttribute('aria-label');
    if (label) trigger.setAttribute('aria-label', label);
    const menu = document.createElement('ul');
    menu.className = 'select-menu';
    menu.setAttribute('role', 'listbox');
    wrap.append(native, trigger, menu);
    let active = -1;

    const options = () => [...native.options];
    const sync = () => {
      const opt = native.options[native.selectedIndex];
      trigger.innerHTML = `<span class="value">${escapeHtml(opt?.text ?? '')}</span>${icon('chevron')}`;
      menu.innerHTML = options().map((o, i) =>
        `<li class="select-option" role="option" data-i="${i}" aria-selected="${o.selected}">${escapeHtml(o.text)}</li>`).join('');
    };
    const setActive = (i) => {
      active = Math.max(0, Math.min(i, native.options.length - 1));
      menu.querySelectorAll('.select-option').forEach((li, j) => li.classList.toggle('active', j === active));
      menu.children[active]?.scrollIntoView({ block: 'nearest' });
    };
    const open = () => {
      document.querySelectorAll('.select.open').forEach((s) => s !== wrap && s.dispatchEvent(new Event('close')));
      sync();
      const r = trigger.getBoundingClientRect();
      const below = (wrap.closest('dialog')?.getBoundingClientRect().bottom ?? window.innerHeight) - r.bottom;
      wrap.classList.toggle('up', below < Math.min(290, native.options.length * 36 + 16) && r.top > below);
      wrap.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      setActive(native.selectedIndex);
    };
    const close = () => {
      wrap.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    };
    const choose = (i) => {
      if (native.selectedIndex !== i) {
        native.selectedIndex = i;
        native.dispatchEvent(new Event('change', { bubbles: true }));
      }
      sync();
      close();
      trigger.focus();
    };

    wrap.addEventListener('close', close);
    trigger.addEventListener('click', () => (wrap.classList.contains('open') ? close() : open()));
    menu.addEventListener('mousedown', (e) => e.preventDefault());
    menu.addEventListener('click', (e) => {
      const li = e.target.closest('[data-i]');
      if (li) choose(Number(li.dataset.i));
    });
    trigger.addEventListener('keydown', (e) => {
      const isOpen = wrap.classList.contains('open');
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        if (!isOpen) return open();
        setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
      } else if (['Enter', ' '].includes(e.key) && isOpen) {
        e.preventDefault();
        choose(active);
      } else if (e.key === 'Escape' || e.key === 'Tab') {
        close();
      }
    });
    native.addEventListener('change', sync);
    native.refresh = sync;
    sync();
  });
}
document.addEventListener('click', (e) => {
  const path = e.composedPath();
  document.querySelectorAll('.select.open').forEach((s) => !path.includes(s) && s.dispatchEvent(new Event('close')));
});

// ---------- PWA: modo offline e instalación ----------
function updateOnlineState() {
  let banner = document.getElementById('offline-banner');
  if (!navigator.onLine) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'offline-banner';
      banner.className = 'offline-banner';
      banner.setAttribute('role', 'status');
      banner.textContent = 'Sin conexión · mostrando la última versión guardada';
      document.body.append(banner);
    }
  } else if (banner) {
    banner.remove();
    toast('Conexión restablecida');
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

// ---------- Cuenta (perfil, contraseña, cerrar sesión) ----------
function openAccount() {
  let dlg = document.getElementById('account-dialog');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'account-dialog';
    dlg.className = 'modal';
    dlg.setAttribute('aria-labelledby', 'account-title');
    dlg.innerHTML = `
      <h2 id="account-title">Tu cuenta</h2>
      <form id="profile-form" novalidate>
        <div class="field">
          <label for="acc-psn">ID de PlayStation Network</label>
          <input class="input" id="acc-psn" name="psnOnlineId" maxlength="16" autocomplete="off" placeholder="Opcional">
          <span class="err" data-err="psnOnlineId"></span>
        </div>
        <div style="display:flex;justify-content:flex-end"><button class="btn btn-secondary btn-sm" type="submit">Guardar</button></div>
      </form>
      <hr class="divider">
      <form id="password-form" novalidate>
        <div class="field-row">
          <div class="field"><label for="acc-cur">Contraseña actual</label><input class="input" id="acc-cur" name="currentPassword" type="password" autocomplete="current-password"><span class="err" data-err="currentPassword"></span></div>
          <div class="field"><label for="acc-new">Nueva contraseña</label><input class="input" id="acc-new" name="newPassword" type="password" autocomplete="new-password"><span class="err" data-err="newPassword"></span></div>
        </div>
        <div style="display:flex;justify-content:flex-end"><button class="btn btn-secondary btn-sm" type="submit">Cambiar contraseña</button></div>
      </form>
      <hr class="divider">
      <div class="dialog-actions" style="justify-content:space-between;margin-top:0">
        <button class="btn btn-danger btn-sm" type="button" id="acc-reset">Reiniciar progreso</button>
        <div style="display:flex;gap:.5rem">
          <button class="btn btn-ghost btn-sm" type="button" id="acc-logout">${icon('logout')} Cerrar sesión</button>
          <button class="btn btn-secondary btn-sm" type="button" id="acc-close">Listo</button>
        </div>
      </div>`;
    document.body.append(dlg);

    dlg.querySelector('#acc-close').onclick = () => dlg.close();
    dlg.querySelector('#acc-logout').onclick = () => { Session.clear(); location.href = './'; };
    dlg.querySelector('#acc-reset').onclick = async () => {
      if (!confirm('Se borrarán todos los trofeos que marcaste. ¿Continuar?')) return;
      try {
        await api('progress', { method: 'DELETE' });
        location.reload();
      } catch (err) { toast(err.message, 'error'); }
    };
    dlg.querySelector('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      try {
        Session.setUser(await api('auth/me', { method: 'PATCH', body: { psnOnlineId: form.psnOnlineId.value.trim() } }));
        showFieldErrors(form, {});
        toast('Perfil actualizado');
      } catch (err) { showFieldErrors(form, err); toast(err.message, 'error'); }
    });
    dlg.querySelector('#password-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      try {
        await api('auth/me/password', { method: 'PUT', body: Object.fromEntries(new FormData(form)) });
        form.reset();
        showFieldErrors(form, {});
        toast('Contraseña actualizada');
      } catch (err) { showFieldErrors(form, err); toast(err.message, 'error'); }
    });
  }
  dlg.querySelector('#acc-psn').value = Session.user?.psnOnlineId || '';
  dlg.querySelector('#password-form').reset();
  dlg.showModal();
}
document.addEventListener('click', (e) => { if (e.target.closest('#account-btn')) openAccount(); });
