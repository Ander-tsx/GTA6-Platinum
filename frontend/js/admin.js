// Administración: CRUD de trofeos, categorías y ruta; moderación de comentarios; usuarios
if (!Session.token) location.replace('login.html?next=admin.html');
else if (!Session.isAdmin) location.replace('./');

const $ = (sel) => document.querySelector(sel);
const data = { trophies: [], categories: [], roadmap: [], comments: [], users: [] };
let current = 'trophies';
let query = '';

const muted = (s) => `<div class="sub">${s}</div>`;
const options = (list, selected, label, empty) =>
  `<option value="">${empty}</option>` + list.map((x) => `<option value="${x.id}" ${selected === x.id ? 'selected' : ''}>${escapeHtml(label(x))}</option>`).join('');

// ---------- Definición de cada vista ----------
const views = {
  trophies: {
    endpoint: 'admin/trophies',
    search: (t) => `${t.name} ${t.description} ${t.categoryName || ''}`,
    columns: [
      ['Trofeo', (t) => `<span style="display:inline-flex;align-items:center;gap:.5rem"><span class="dot-grade ${t.grade}"></span>${escapeHtml(t.name)}</span>${muted(escapeHtml(t.description))}`],
      ['Categoría', (t) => escapeHtml(t.categoryName || '—')],
      ['Paso', (t) => (t.roadmapStepNumber ? `<span class="mono">${t.roadmapStepNumber}</span>` : '—')],
      ['Guía', (t) => (t.guide ? '<span class="badge ok">Sí</span>' : '<span class="muted">—</span>')],
      ['Consejos', (t) => `<span class="mono">${t.commentCount}</span>`],
    ],
    form: (t = {}) => `
      <div class="field"><label for="f-name">Nombre</label><input class="input" id="f-name" name="name" maxlength="80" value="${escapeHtml(t.name)}"><span class="err" data-err="name"></span></div>
      <div class="field-row">
        <div class="field"><label for="f-grade">Grado</label><select id="f-grade" name="grade">
          ${Object.entries(GRADE_LABEL).map(([k, v]) => `<option value="${k}" ${(t.grade || 'BRONZE') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="field"><label for="f-sort">Orden</label><input class="input" id="f-sort" name="sortOrder" type="number" min="0" max="999" value="${t.sortOrder ?? data.trophies.length}"></div>
      </div>
      <div class="field"><label for="f-desc">Cómo se obtiene</label><input class="input" id="f-desc" name="description" maxlength="255" value="${escapeHtml(t.description)}"><span class="err" data-err="description"></span></div>
      <div class="field"><label for="f-tip">Consejo corto</label><input class="input" id="f-tip" name="tip" maxlength="500" value="${escapeHtml(t.tip)}" placeholder="Opcional"></div>
      <div class="field"><label for="f-guide">Guía</label><textarea class="textarea" id="f-guide" name="guide" maxlength="8000" rows="5" placeholder="Opcional. Usa saltos de línea para separar párrafos.">${escapeHtml(t.guide)}</textarea><span class="err" data-err="guide"></span></div>
      <div class="field-row">
        <div class="field"><label for="f-cat">Categoría</label><select id="f-cat" name="categoryId">${options(data.categories, t.categoryId, (c) => c.name, 'Sin categoría')}</select></div>
        <div class="field"><label for="f-step">Paso de la ruta</label><select id="f-step" name="roadmapStepId">${options(data.roadmap, t.roadmapStepId, (r) => `${r.stepNumber} · ${r.title}`, 'Sin paso')}</select></div>
      </div>
      <div class="checks">
        <label class="checkbox"><input type="checkbox" name="hidden" ${t.hidden ? 'checked' : ''}> Oculto en el juego</label>
        <label class="checkbox"><input type="checkbox" name="missable" ${t.missable ? 'checked' : ''}> Perdible</label>
      </div>`,
    toBody: (fd) => ({
      name: fd.get('name'), grade: fd.get('grade'), description: fd.get('description'), tip: fd.get('tip'), guide: fd.get('guide'),
      hidden: fd.has('hidden'), missable: fd.has('missable'),
      categoryId: fd.get('categoryId') ? Number(fd.get('categoryId')) : null,
      roadmapStepId: fd.get('roadmapStepId') ? Number(fd.get('roadmapStepId')) : null,
      sortOrder: Number(fd.get('sortOrder') || 0),
    }),
  },
  categories: {
    endpoint: 'admin/categories',
    search: (c) => `${c.name} ${c.description || ''}`,
    columns: [
      ['Nombre', (c) => `${escapeHtml(c.name)}${c.description ? muted(escapeHtml(c.description)) : ''}`],
      ['Trofeos', (c) => `<span class="mono">${data.trophies.filter((t) => t.categoryId === c.id).length}</span>`],
      ['Orden', (c) => `<span class="mono">${c.sortOrder}</span>`],
    ],
    form: (c = {}) => `
      <div class="field"><label for="f-name">Nombre</label><input class="input" id="f-name" name="name" maxlength="60" value="${escapeHtml(c.name)}"><span class="err" data-err="name"></span></div>
      <div class="field"><label for="f-desc">Descripción</label><input class="input" id="f-desc" name="description" maxlength="255" value="${escapeHtml(c.description)}" placeholder="Opcional"></div>
      <div class="field"><label for="f-sort">Orden</label><input class="input" id="f-sort" name="sortOrder" type="number" min="0" max="999" value="${c.sortOrder ?? data.categories.length}"></div>`,
    toBody: (fd) => ({ name: fd.get('name'), description: fd.get('description'), sortOrder: Number(fd.get('sortOrder') || 0) }),
  },
  roadmap: {
    endpoint: 'admin/roadmap',
    search: (r) => `${r.title} ${r.description}`,
    columns: [
      ['Paso', (r) => `<span class="mono">${String(r.stepNumber).padStart(2, '0')}</span>`],
      ['Título', (r) => `${escapeHtml(r.title)}${muted(escapeHtml(r.description))}`],
      ['Horas', (r) => (r.estimatedHours ? `<span class="mono">${r.estimatedHours}</span>` : '—')],
      ['Trofeos', (r) => `<span class="mono">${data.trophies.filter((t) => t.roadmapStepId === r.id).length}</span>`],
    ],
    form: (r = {}) => `
      <div class="field-row">
        <div class="field"><label for="f-num">Número</label><input class="input" id="f-num" name="stepNumber" type="number" min="1" max="99" value="${r.stepNumber ?? data.roadmap.length + 1}"><span class="err" data-err="stepNumber"></span></div>
        <div class="field"><label for="f-hours">Horas estimadas</label><input class="input" id="f-hours" name="estimatedHours" type="number" min="0" max="1000" value="${r.estimatedHours ?? ''}"></div>
      </div>
      <div class="field"><label for="f-title">Título</label><input class="input" id="f-title" name="title" maxlength="80" value="${escapeHtml(r.title)}"><span class="err" data-err="title"></span></div>
      <div class="field"><label for="f-desc">Descripción</label><textarea class="textarea" id="f-desc" name="description" maxlength="1000" rows="4">${escapeHtml(r.description)}</textarea><span class="err" data-err="description"></span></div>`,
    toBody: (fd) => ({
      stepNumber: Number(fd.get('stepNumber')), title: fd.get('title'), description: fd.get('description'),
      estimatedHours: fd.get('estimatedHours') ? Number(fd.get('estimatedHours')) : null,
    }),
  },
  comments: {
    endpoint: 'comments',
    readonly: true,
    search: (c) => `${c.body} ${c.authorName} ${c.trophyName}`,
    columns: [
      ['Comentario', (c) => `<div style="display:flex;gap:.75rem;align-items:flex-start">
          ${c.imageUrl ? `<a href="${escapeHtml(c.imageUrl)}" target="_blank" rel="noopener"><img class="thumb" src="${escapeHtml(c.imageUrl)}" alt=""></a>` : ''}
          <div>${escapeHtml(c.body.length > 160 ? `${c.body.slice(0, 160)}…` : c.body)}</div></div>`],
      ['Trofeo', (c) => `<a href="trophy.html?id=${c.trophyId}#c${c.id}" style="text-decoration:underline;text-underline-offset:3px">${escapeHtml(c.trophyName)}</a>`],
      ['Autor', (c) => escapeHtml(c.authorName)],
      ['Útil', (c) => `<span class="mono">${c.helpful}</span>`],
      ['Fecha', (c) => `<span class="muted" title="${new Date(c.createdAt).toLocaleString('es-MX')}">${timeAgo(c.createdAt)}</span>`],
    ],
  },
  users: {
    endpoint: 'admin/users',
    readonly: true,
    search: (u) => `${u.username} ${u.email} ${u.psnOnlineId || ''}`,
    columns: [
      ['Usuario', (u) => `${escapeHtml(u.username)}${muted(escapeHtml(u.email))}`],
      ['PSN', (u) => escapeHtml(u.psnOnlineId || '—')],
      ['Rol', (u) => `<select data-role="${u.id}" aria-label="Rol de ${escapeHtml(u.username)}">
          <option value="PLAYER" ${u.role === 'PLAYER' ? 'selected' : ''}>Jugador</option>
          <option value="SUPERADMIN" ${u.role === 'SUPERADMIN' ? 'selected' : ''}>Administrador</option></select>`],
      ['Activo', (u) => `<label class="switch"><input type="checkbox" data-active="${u.id}" ${u.active ? 'checked' : ''} aria-label="Cuenta activa"></label>`],
    ],
  },
};

// ---------- Carga y render ----------
async function loadAll() {
  try {
    const [trophies, categories, roadmap, comments, users] = await Promise.all([
      api('trophies'), api('categories'), api('roadmap'), api('admin/comments'), api('admin/users'),
    ]);
    Object.assign(data, { trophies, categories, roadmap, comments, users });
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function render() {
  const view = views[current];
  document.querySelectorAll('[data-view]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.view === current)));
  $('#new-btn').hidden = !!view.readonly;
  $('#stats').textContent = `${data.trophies.length} trofeos · ${data.categories.length} categorías · ${data.comments.length} comentarios recientes · ${data.users.length} usuarios`;
  const q = query.toLowerCase();
  const rows = data[current].filter((r) => !q || view.search(r).toLowerCase().includes(q));
  if (!rows.length) {
    $('#table').innerHTML = `<div class="table-wrap"><p class="empty">${q ? 'Sin resultados.' : 'Todavía no hay registros.'}</p></div>`;
    return;
  }
  $('#table').innerHTML = `<div class="table-wrap"><table>
    <thead><tr>${view.columns.map(([h]) => `<th scope="col">${h}</th>`).join('')}<th><span class="sr-only">Acciones</span></th></tr></thead>
    <tbody>${rows.map((row) => `<tr>${view.columns.map(([, fn]) => `<td>${fn(row)}</td>`).join('')}
      <td class="actions">
        ${view.readonly ? '' : `<button class="btn btn-ghost btn-sm" data-edit="${row.id}">Editar</button>`}
        <button class="btn btn-ghost btn-sm" data-delete="${row.id}" aria-label="Eliminar">${icon('trash')}</button>
      </td></tr>`).join('')}</tbody></table></div>`;
  enhanceSelects($('#table'));
}

// ---------- Formulario ----------
const dialog = $('#edit-dialog');
const form = $('#edit-form');
let editingId = null;
const TITLES = { trophies: 'trofeo', categories: 'categoría', roadmap: 'paso' };

function openForm(id = null) {
  editingId = id;
  const row = id ? data[current].find((r) => r.id === id) : undefined;
  $('#dialog-title').textContent = `${id ? 'Editar' : 'Nuevo'} ${TITLES[current]}`;
  $('#form-fields').innerHTML = views[current].form(row);
  $('#form-msg').textContent = '';
  enhanceSelects(form);
  dialog.showModal();
  form.querySelector('.input')?.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const view = views[current];
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await api(editingId ? `${view.endpoint}/${editingId}` : view.endpoint, {
      method: editingId ? 'PUT' : 'POST', body: view.toBody(new FormData(form)),
    });
    dialog.close();
    toast(editingId ? 'Cambios guardados' : 'Creado');
    await loadAll();
  } catch (err) {
    showFieldErrors(form, err);
    $('#form-msg').textContent = Object.keys(err.fields).length ? 'Revisa los campos marcados.' : err.message;
  } finally {
    button.disabled = false;
  }
});

$('#cancel-btn').onclick = () => dialog.close();
$('#new-btn').onclick = () => openForm();
$('#a-q').addEventListener('input', (e) => { query = e.target.value.trim(); render(); });

document.querySelectorAll('[data-view]').forEach((tab) => tab.addEventListener('click', () => {
  current = tab.dataset.view;
  query = '';
  $('#a-q').value = '';
  render();
}));

document.addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  if (edit) return openForm(Number(edit.dataset.edit));
  const del = e.target.closest('[data-delete]');
  if (!del) return;
  if (!confirm('¿Eliminar este registro? No se puede deshacer.')) return;
  try {
    await api(`${views[current].endpoint}/${del.dataset.delete}`, { method: 'DELETE' });
    toast('Eliminado');
    await loadAll();
  } catch (err) {
    toast(err.message, 'error');
  }
});

document.addEventListener('change', async (e) => {
  const role = e.target.closest('[data-role]');
  const active = e.target.closest('[data-active]');
  if (!role && !active) return;
  const id = Number(role ? role.dataset.role : active.dataset.active);
  try {
    await api(`admin/users/${id}`, { method: 'PATCH', body: role ? { role: role.value } : { active: active.checked } });
    toast('Usuario actualizado');
  } catch (err) {
    toast(err.message, 'error');
  }
  await loadAll();
});

renderTopbar($('#topbar'));
loadAll();
