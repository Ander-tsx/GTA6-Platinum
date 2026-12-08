// Inicio: ruta al platino, lista de trofeos y progreso del jugador
const state = {
  trophies: [],
  categories: [],
  roadmap: [],
  earned: new Set(),
  filters: { q: '', grade: '', category: '', status: '', step: '', spoilers: false },
};

const $ = (sel) => document.querySelector(sel);
const FILTER_KEY = 'platinum.filters';

// ---------- Carga ----------
async function load() {
  renderTopbar($('#topbar'));
  restoreFilters();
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
      state.earned = new Set((await api('progress')).earnedIds);
      localStorage.setItem('platinum.progress', JSON.stringify([...state.earned]));
    } catch {
      state.earned = new Set(JSON.parse(localStorage.getItem('platinum.progress') || '[]'));
    }
  }
  fillFilters();
  render();
}

function restoreFilters() {
  try {
    Object.assign(state.filters, JSON.parse(sessionStorage.getItem(FILTER_KEY)) || {});
  } catch { /* sin filtros guardados */ }
  $('#f-q').value = state.filters.q;
  $('#f-status').value = state.filters.status;
  $('#f-spoilers').checked = state.filters.spoilers;
  document.querySelectorAll('[data-grade]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grade === state.filters.grade)));
}

function saveFilters() {
  sessionStorage.setItem(FILTER_KEY, JSON.stringify(state.filters));
}

// ---------- Render ----------
function render() {
  renderHero();
  renderRoadmap();
  renderTrophies();
}

function renderHero() {
  const total = state.trophies.length;
  const earned = state.trophies.filter((t) => state.earned.has(t.id)).length;
  const pct = total ? Math.round((earned * 100) / total) : 0;
  const count = (g) => state.trophies.filter((t) => t.grade === g).length;
  const got = (g) => state.trophies.filter((t) => t.grade === g && state.earned.has(t.id)).length;

  $('#stat-total').textContent = total;
  $('#stat-hours').textContent = `${state.roadmap.reduce((s, r) => s + (r.estimatedHours || 0), 0)} h`;
  $('#stat-missable').textContent = state.trophies.filter((t) => t.missable).length;

  $('#progress').innerHTML = Session.token
    ? `<div class="top"><span class="muted" style="font-size:14px">Tu progreso</span><span class="muted mono" style="font-size:13px">${earned}/${total}</span></div>
       <div class="pct" style="margin-top:.6rem">${pct}%</div>
       <div class="bar"><i style="width:${pct}%"></i></div>
       <div class="grade-breakdown">
         ${['PLATINUM', 'GOLD', 'SILVER', 'BRONZE'].map((g) =>
           `<div><span class="grade ${g}">${GRADE_LABEL[g]}</span><b>${got(g)}/${count(g)}</b></div>`).join('')}
       </div>`
    : `<div class="top"><span class="muted" style="font-size:14px">Tu progreso</span></div>
       <div class="pct" style="margin-top:.6rem;color:var(--subtle)">0%</div>
       <div class="bar"><i style="width:0"></i></div>
       <p class="muted" style="font-size:14px;margin-bottom:1rem">Crea una cuenta para marcar trofeos y ver cuánto te falta.</p>
       <a class="btn btn-primary btn-sm" href="login.html?tab=register">Crear cuenta</a>`;
}

function renderRoadmap() {
  $('#roadmap').innerHTML = state.roadmap.map((step) => {
    const inStep = state.trophies.filter((t) => t.roadmapStepId === step.id);
    const done = inStep.filter((t) => state.earned.has(t.id)).length;
    const pct = inStep.length ? Math.round((done * 100) / inStep.length) : 0;
    return `<article class="card step">
      <div class="meta"><span>Paso ${String(step.stepNumber).padStart(2, '0')}</span>${step.estimatedHours ? `<span>~${step.estimatedHours} h</span>` : ''}</div>
      <h3>${escapeHtml(step.title)}</h3>
      <p>${escapeHtml(step.description)}</p>
      ${Session.token ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}
      <div class="foot">
        <span>${Session.token ? `${done} de ${inStep.length}` : `${inStep.length} trofeos`}</span>
        <button class="link-btn" data-step="${step.id}">Ver trofeos ${icon('right')}</button>
      </div>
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
  if (f.status === 'missable' && !t.missable) return false;
  if (f.q) {
    const q = f.q.toLowerCase();
    const visibleText = isSpoiler(t) ? t.name : `${t.name} ${t.description} ${t.tip || ''}`;
    if (!visibleText.toLowerCase().includes(q)) return false;
  }
  return true;
}

const isSpoiler = (t) => t.hidden && !state.filters.spoilers && !state.earned.has(t.id);

function renderTrophies() {
  const list = state.trophies.filter(matches);
  $('#result-count').textContent = `${list.length} de ${state.trophies.length} trofeos`;
  if (!list.length) {
    $('#trophy-list').innerHTML = '<p class="empty">Ningún trofeo coincide con los filtros.</p>';
    return;
  }
  $('#trophy-list').innerHTML = list.map((t) => {
    const earned = state.earned.has(t.id);
    return `<div class="trophy-row ${earned ? 'earned' : ''}" data-open="${t.id}">
      <button class="check" data-toggle="${t.id}" aria-pressed="${earned}"
        aria-label="${earned ? 'Desmarcar' : 'Marcar como obtenido'}: ${escapeHtml(t.name)}">${icon('check')}</button>
      <div style="min-width:0">
        <a class="name" href="trophy.html?id=${t.id}"><span class="dot-grade ${t.grade}" title="${GRADE_LABEL[t.grade]}"></span><span class="title">${escapeHtml(t.name)}</span></a>
        <p class="desc">${isSpoiler(t) ? '<span class="spoiler-text">Trofeo oculto · contiene spoilers</span>' : escapeHtml(t.description)}</p>
      </div>
      <div class="side">
        <span class="badges">
          ${t.missable ? '<span class="badge warn">Perdible</span>' : ''}
          ${t.categoryName ? `<span class="badge">${escapeHtml(t.categoryName)}</span>` : ''}
        </span>
        <span class="count" title="Consejos de la comunidad">${icon('message')}${t.commentCount}</span>
      </div>
      <span class="chev">${icon('right')}</span>
    </div>`;
  }).join('');
}

function fillFilters() {
  const cat = $('#f-category');
  cat.innerHTML = '<option value="">Todas las categorías</option>' +
    state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  cat.value = state.filters.category;
  const step = $('#f-step');
  step.innerHTML = '<option value="">Todos los pasos</option>' +
    state.roadmap.map((r) => `<option value="${r.id}">Paso ${r.stepNumber} · ${escapeHtml(r.title)}</option>`).join('');
  step.value = state.filters.step;
  enhanceSelects(document.querySelector('.toolbar'));
  [cat, step, $('#f-status')].forEach((s) => s.refresh?.());
}

// ---------- Acciones ----------
async function toggleTrophy(id, button) {
  if (!Session.token) {
    toast('Inicia sesión para guardar tu progreso', 'error');
    return;
  }
  if (!navigator.onLine) {
    toast('Sin conexión: no se puede guardar el progreso', 'error');
    return;
  }
  const earned = state.earned.has(id);
  // Respuesta inmediata; si falla se revierte
  earned ? state.earned.delete(id) : state.earned.add(id);
  render();
  try {
    state.earned = new Set((await api(`progress/${id}`, { method: earned ? 'DELETE' : 'PUT' })).earnedIds);
    localStorage.setItem('platinum.progress', JSON.stringify([...state.earned]));
    renderHero();
    if (!earned && state.earned.size === state.trophies.length) toast('Platino conseguido. Felicidades.');
  } catch (err) {
    earned ? state.earned.add(id) : state.earned.delete(id);
    render();
    toast(err.message, 'error');
  }
}

document.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-toggle]');
  if (toggle) {
    e.preventDefault();
    return toggleTrophy(Number(toggle.dataset.toggle), toggle);
  }
  const step = e.target.closest('[data-step]');
  if (step) {
    state.filters.step = step.dataset.step;
    $('#f-step').value = step.dataset.step;
    $('#f-step').refresh?.();
    saveFilters();
    renderTrophies();
    $('#trophies').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const grade = e.target.closest('[data-grade]');
  if (grade) {
    state.filters.grade = grade.dataset.grade;
    document.querySelectorAll('[data-grade]').forEach((b) => b.setAttribute('aria-pressed', String(b === grade)));
    saveFilters();
    renderTrophies();
    return;
  }
  const row = e.target.closest('[data-open]');
  if (row && !e.target.closest('a')) location.href = `trophy.html?id=${row.dataset.open}`;
});

const bindFilter = (sel, key, prop = 'value') => $(sel).addEventListener(prop === 'checked' ? 'change' : 'input', (e) => {
  state.filters[key] = prop === 'checked' ? e.target.checked : e.target.value.trim();
  saveFilters();
  renderTrophies();
});
bindFilter('#f-q', 'q');
['#f-category', '#f-step', '#f-status'].forEach((sel) => $(sel).addEventListener('change', (e) => {
  state.filters[{ '#f-category': 'category', '#f-step': 'step', '#f-status': 'status' }[sel]] = e.target.value;
  saveFilters();
  renderTrophies();
}));
bindFilter('#f-spoilers', 'spoilers', 'checked');

load();
