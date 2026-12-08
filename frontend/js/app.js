// Guía y progreso del jugador
const GRADE_LABEL = { PLATINUM: 'Platino', GOLD: 'Oro', SILVER: 'Plata', BRONZE: 'Bronce' };
const GRADE_SHORT = { PLATINUM: 'P', GOLD: 'O', SILVER: 'Pl', BRONZE: 'B' };

const state = {
  trophies: [],
  categories: [],
  roadmap: [],
  earned: new Set(),
  filters: { q: '', grade: '', category: '', status: '', step: '', spoilers: false },
  revealed: new Set(),
};

const $ = (sel) => document.querySelector(sel);

// ---------- Carga ----------
async function load() {
  try {
    const [trophies, categories, roadmap] = await Promise.all([api('trophies'), api('categories'), api('roadmap')]);
    Object.assign(state, { trophies, categories, roadmap });
    localStorage.setItem('platinum.cache', JSON.stringify({ trophies, categories, roadmap }));
  } catch (err) {
    const cache = JSON.parse(localStorage.getItem('platinum.cache') || 'null');
    if (!cache) {
      $('#trophy-list').innerHTML = `<p class="empty">${escapeHtml(err.message)}</p>`;
      return;
    }
    Object.assign(state, cache);
  }
  if (Session.token) {
    try {
      applyProgress(await api('progress'));
      localStorage.setItem('platinum.progress', JSON.stringify([...state.earned]));
    } catch {
      state.earned = new Set(JSON.parse(localStorage.getItem('platinum.progress') || '[]'));
    }
  }
  fillCategoryFilter();
  render();
}

function applyProgress(progress) {
  state.earned = new Set(progress.earnedIds);
}

// ---------- Render ----------
function render() {
  renderHeader();
  renderHero();
  renderRoadmap();
  renderTrophies();
}

function renderHeader() {
  const nav = $('#nav');
  const user = Session.user;
  if (!user) {
    nav.innerHTML = `<button class="btn btn-ghost btn-sm" data-install hidden>Instalar</button>
      <a class="btn btn-ghost btn-sm" href="login.html">Entrar</a>
      <a class="btn btn-primary btn-sm" href="login.html?tab=register">Crear cuenta</a>`;
    return;
  }
  nav.innerHTML = `<button class="btn btn-ghost btn-sm" data-install hidden>Instalar</button>
    <span class="who">Hola, <strong>${escapeHtml(user.username)}</strong></span>
    ${Session.isAdmin ? '<a class="btn btn-ghost btn-sm" href="admin.html">Panel admin</a>' : ''}
    <button class="btn btn-ghost btn-sm" id="profile-btn">Perfil</button>
    <button class="btn btn-ghost btn-sm" id="logout-btn">Salir</button>`;
  $('#logout-btn').onclick = () => { Session.clear(); location.reload(); };
  $('#profile-btn').onclick = openProfile;
}

function renderHero() {
  const total = state.trophies.length;
  const earned = state.trophies.filter((t) => state.earned.has(t.id)).length;
  const pct = total ? Math.round((earned * 100) / total) : 0;
  $('#ring').style.setProperty('--p', pct);
  $('#ring-pct').textContent = `${pct}%`;
  $('#ring-label').textContent = Session.token ? `${earned} / ${total} trofeos` : 'Entra para guardar';
  const count = (g) => state.trophies.filter((t) => t.grade === g).length;
  $('#fact-total').textContent = total;
  $('#fact-gold').textContent = count('GOLD');
  $('#fact-silver').textContent = count('SILVER');
  $('#fact-bronze').textContent = count('BRONZE');
  $('#fact-hours').textContent = `~${state.roadmap.reduce((s, r) => s + (r.estimatedHours || 0), 0)}h`;
}

function renderRoadmap() {
  $('#roadmap').innerHTML = state.roadmap.map((step) => {
    const inStep = state.trophies.filter((t) => t.roadmapStepId === step.id);
    const done = inStep.filter((t) => state.earned.has(t.id)).length;
    const pct = inStep.length ? Math.round((done * 100) / inStep.length) : 0;
    return `<article class="step">
      <span class="num">0${step.stepNumber}</span>
      ${step.estimatedHours ? `<span class="hours">~${step.estimatedHours} h</span>` : ''}
      <h3>${escapeHtml(step.title)}</h3>
      <p>${escapeHtml(step.description)}</p>
      <div class="bar" aria-label="${done} de ${inStep.length} trofeos"><i style="width:${pct}%"></i></div>
      <p style="margin-top:.4rem;font-size:.8rem">${done} / ${inStep.length} trofeos
        <button class="btn btn-ghost btn-sm" style="margin-left:.4rem" data-step="${step.id}">Ver</button></p>
    </article>`;
  }).join('');
}

function matches(t) {
  const f = state.filters;
  if (f.grade && t.grade !== f.grade) return false;
  if (f.category && String(t.categoryId) !== f.category) return false;
  if (f.step && String(t.roadmapStepId) !== f.step) return false;
  if (f.status === 'pending' && state.earned.has(t.id)) return false;
  if (f.status === 'earned' && !state.earned.has(t.id)) return false;
  if (f.q) {
    const q = f.q.toLowerCase();
    const text = `${t.name} ${t.description} ${t.tip || ''} ${t.categoryName || ''}`.toLowerCase();
    if (!text.includes(q)) return false;
  }
  return true;
}

function renderTrophies() {
  const list = state.trophies.filter(matches);
  $('#result-count').textContent = `${list.length} trofeo${list.length === 1 ? '' : 's'}`;
  if (!list.length) {
    $('#trophy-list').innerHTML = '<p class="empty">Ningún trofeo coincide con los filtros.</p>';
    return;
  }
  $('#trophy-list').innerHTML = list.map((t) => {
    const earned = state.earned.has(t.id);
    const blur = t.hidden && !state.filters.spoilers && !state.revealed.has(t.id) && !earned;
    return `<article class="trophy ${earned ? 'earned' : ''}">
      <span class="medal ${t.grade}" title="${GRADE_LABEL[t.grade]}" aria-label="${GRADE_LABEL[t.grade]}">${GRADE_SHORT[t.grade]}</span>
      <div>
        <div class="t-name">${escapeHtml(t.name)}</div>
        <div class="${blur ? 'spoiler' : ''}" ${blur ? `data-reveal="${t.id}" title="Spoiler: clic para ver" tabindex="0" role="button"` : ''}>
          <p class="t-desc">${escapeHtml(t.description)}</p>
          ${t.tip ? `<p class="t-tip">${escapeHtml(t.tip)}</p>` : ''}
        </div>
        <div class="tags">
          ${t.categoryName ? `<span class="tag">${escapeHtml(t.categoryName)}</span>` : ''}
          ${t.roadmapStepNumber ? `<span class="tag">Paso ${t.roadmapStepNumber}</span>` : ''}
          ${t.hidden ? '<span class="tag hidden">Oculto</span>' : ''}
          ${t.missable ? '<span class="tag warn">Perdible</span>' : ''}
        </div>
      </div>
      <button class="check" data-toggle="${t.id}" aria-pressed="${earned}"
        aria-label="${earned ? 'Desmarcar' : 'Marcar'} ${escapeHtml(t.name)}">${earned ? '✓' : ''}</button>
    </article>`;
  }).join('');
}

function fillCategoryFilter() {
  $('#f-category').innerHTML = '<option value="">Todas las categorías</option>' +
    state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  $('#f-step').innerHTML = '<option value="">Todos los pasos</option>' +
    state.roadmap.map((r) => `<option value="${r.id}">Paso ${r.stepNumber}: ${escapeHtml(r.title)}</option>`).join('');
}

// ---------- Acciones ----------
async function toggleTrophy(id, button) {
  if (!Session.token) {
    toast('Crea una cuenta o entra para guardar tu progreso', 'error');
    return;
  }
  if (!navigator.onLine) {
    toast('Sin conexión: no se puede guardar el progreso', 'error');
    return;
  }
  button.disabled = true;
  try {
    const earned = state.earned.has(id);
    applyProgress(await api(`progress/${id}`, { method: earned ? 'DELETE' : 'PUT' }));
    localStorage.setItem('platinum.progress', JSON.stringify([...state.earned]));
    render();
    if (!earned && state.earned.size === state.trophies.length) toast('¡Platino conseguido! 🏆');
  } catch (err) {
    toast(err.message, 'error');
    button.disabled = false;
  }
}

document.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-toggle]');
  if (toggle) return toggleTrophy(Number(toggle.dataset.toggle), toggle);
  const reveal = e.target.closest('[data-reveal]');
  if (reveal) {
    state.revealed.add(Number(reveal.dataset.reveal));
    return renderTrophies();
  }
  const step = e.target.closest('[data-step]');
  if (step) {
    state.filters.step = step.dataset.step;
    $('#f-step').value = step.dataset.step;
    renderTrophies();
    $('#trophies').scrollIntoView({ behavior: 'smooth' });
  }
  const chip = e.target.closest('[data-grade]');
  if (chip) {
    state.filters.grade = chip.dataset.grade;
    document.querySelectorAll('[data-grade]').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    renderTrophies();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('[data-reveal]')) e.target.click();
});

$('#f-q').addEventListener('input', (e) => { state.filters.q = e.target.value.trim(); renderTrophies(); });
$('#f-category').addEventListener('change', (e) => { state.filters.category = e.target.value; renderTrophies(); });
$('#f-step').addEventListener('change', (e) => { state.filters.step = e.target.value; renderTrophies(); });
$('#f-status').addEventListener('change', (e) => { state.filters.status = e.target.value; renderTrophies(); });
$('#f-spoilers').addEventListener('change', (e) => { state.filters.spoilers = e.target.checked; renderTrophies(); });

// ---------- Perfil ----------
const profileDialog = $('#profile-dialog');

function openProfile() {
  const form = $('#profile-form');
  form.psnOnlineId.value = Session.user?.psnOnlineId || '';
  $('#password-form').reset();
  profileDialog.showModal();
}

$('#profile-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    const user = await api('auth/me', { method: 'PATCH', body: { psnOnlineId: form.psnOnlineId.value.trim() } });
    Session.setUser(user);
    showFieldErrors(form, {});
    toast('Perfil actualizado');
  } catch (err) {
    showFieldErrors(form, err);
    toast(err.message, 'error');
  }
});

$('#password-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await api('auth/me/password', { method: 'PUT', body: Object.fromEntries(new FormData(form)) });
    form.reset();
    showFieldErrors(form, {});
    toast('Contraseña actualizada');
  } catch (err) {
    showFieldErrors(form, err);
    toast(err.message, 'error');
  }
});

$('#reset-progress').addEventListener('click', async () => {
  if (!confirm('¿Borrar todo tu progreso? No se puede deshacer.')) return;
  try {
    applyProgress(await api('progress', { method: 'DELETE' }));
    render();
    profileDialog.close();
    toast('Progreso reiniciado');
  } catch (err) {
    toast(err.message, 'error');
  }
});

load();
