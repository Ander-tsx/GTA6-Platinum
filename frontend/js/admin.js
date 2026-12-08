// Panel del SuperAdmin: CRUD de trofeos, categorías, ruta y usuarios
if (!Session.token) location.replace('login.html');
else if (!Session.isAdmin) location.replace('./');

const GRADES = { PLATINUM: 'Platino', GOLD: 'Oro', SILVER: 'Plata', BRONZE: 'Bronce' };
const $ = (sel) => document.querySelector(sel);
const data = { trophies: [], categories: [], roadmap: [], users: [] };
let current = 'trophies';

document.getElementById('who').textContent = Session.user?.username || '';
document.getElementById('logout-btn').onclick = () => { Session.clear(); location.replace('login.html'); };

// ---------- Definición de cada catálogo ----------
const views = {
  trophies: {
    title: 'Trofeos',
    load: () => api('trophies'),
    endpoint: 'admin/trophies',
    columns: [
      ['Trofeo', (t) => `<strong>${escapeHtml(t.name)}</strong><br><small style="color:var(--muted)">${escapeHtml(t.description)}</small>`],
      ['Grado', (t) => GRADES[t.grade]],
      ['Categoría', (t) => escapeHtml(t.categoryName || '—')],
      ['Paso', (t) => t.roadmapStepNumber ?? '—'],
      ['Flags', (t) => [t.hidden && 'Oculto', t.missable && 'Perdible'].filter(Boolean).join(', ') || '—'],
    ],
    form: (t = {}) => `
      <div class="field"><label for="f-name">Nombre</label><input id="f-name" name="name" required maxlength="80" value="${escapeHtml(t.name)}"><span class="err" data-err="name"></span></div>
      <div class="field-row">
        <div class="field"><label for="f-grade">Grado</label><select id="f-grade" name="grade" required>
          ${Object.entries(GRADES).map(([k, v]) => `<option value="${k}" ${t.grade === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="field"><label for="f-sort">Orden</label><input id="f-sort" name="sortOrder" type="number" min="0" max="999" value="${t.sortOrder ?? data.trophies.length}"></div>
      </div>
      <div class="field"><label for="f-desc">Cómo se obtiene</label><textarea id="f-desc" name="description" required maxlength="255" rows="2">${escapeHtml(t.description)}</textarea><span class="err" data-err="description"></span></div>
      <div class="field"><label for="f-tip">Consejo (opcional)</label><textarea id="f-tip" name="tip" maxlength="500" rows="2">${escapeHtml(t.tip)}</textarea></div>
      <div class="field-row">
        <div class="field"><label for="f-cat">Categoría</label><select id="f-cat" name="categoryId"><option value="">Sin categoría</option>
          ${data.categories.map((c) => `<option value="${c.id}" ${t.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-step">Paso de la ruta</label><select id="f-step" name="roadmapStepId"><option value="">Sin paso</option>
          ${data.roadmap.map((r) => `<option value="${r.id}" ${t.roadmapStepId === r.id ? 'selected' : ''}>${r.stepNumber}. ${escapeHtml(r.title)}</option>`).join('')}</select></div>
      </div>
      <div class="checkline">
        <label><input type="checkbox" name="hidden" ${t.hidden ? 'checked' : ''}> Oculto (spoiler)</label>
        <label><input type="checkbox" name="missable" ${t.missable ? 'checked' : ''}> Perdible</label>
      </div>`,
    toBody: (fd) => ({
      name: fd.get('name'), grade: fd.get('grade'), description: fd.get('description'), tip: fd.get('tip'),
      hidden: fd.has('hidden'), missable: fd.has('missable'),
      categoryId: fd.get('categoryId') ? Number(fd.get('categoryId')) : null,
      roadmapStepId: fd.get('roadmapStepId') ? Number(fd.get('roadmapStepId')) : null,
      sortOrder: Number(fd.get('sortOrder') || 0),
    }),
  },
  categories: {
    title: 'Categorías',
    load: () => api('categories'),
    endpoint: 'admin/categories',
    columns: [
      ['Nombre', (c) => `<strong>${escapeHtml(c.name)}</strong>`],
      ['Descripción', (c) => escapeHtml(c.description || '—')],
      ['Trofeos', (c) => data.trophies.filter((t) => t.categoryId === c.id).length],
      ['Orden', (c) => c.sortOrder],
    ],
    form: (c = {}) => `
      <div class="field"><label for="f-name">Nombre</label><input id="f-name" name="name" required maxlength="60" value="${escapeHtml(c.name)}"><span class="err" data-err="name"></span></div>
      <div class="field"><label for="f-desc">Descripción</label><input id="f-desc" name="description" maxlength="255" value="${escapeHtml(c.description)}"></div>
      <div class="field"><label for="f-sort">Orden</label><input id="f-sort" name="sortOrder" type="number" min="0" max="999" value="${c.sortOrder ?? data.categories.length}"></div>`,
    toBody: (fd) => ({ name: fd.get('name'), description: fd.get('description'), sortOrder: Number(fd.get('sortOrder') || 0) }),
  },
  roadmap: {
    title: 'Ruta al platino',
    load: () => api('roadmap'),
    endpoint: 'admin/roadmap',
    columns: [
      ['Paso', (r) => `<strong>${r.stepNumber}</strong>`],
      ['Título', (r) => `<strong>${escapeHtml(r.title)}</strong><br><small style="color:var(--muted)">${escapeHtml(r.description)}</small>`],
      ['Horas', (r) => r.estimatedHours ?? '—'],
      ['Trofeos', (r) => data.trophies.filter((t) => t.roadmapStepId === r.id).length],
    ],
    form: (r = {}) => `
      <div class="field-row">
        <div class="field"><label for="f-num">Número de paso</label><input id="f-num" name="stepNumber" type="number" min="1" max="99" required value="${r.stepNumber ?? data.roadmap.length + 1}"><span class="err" data-err="stepNumber"></span></div>
        <div class="field"><label for="f-hours">Horas estimadas</label><input id="f-hours" name="estimatedHours" type="number" min="0" max="1000" value="${r.estimatedHours ?? ''}"></div>
      </div>
      <div class="field"><label for="f-title">Título</label><input id="f-title" name="title" required maxlength="80" value="${escapeHtml(r.title)}"><span class="err" data-err="title"></span></div>
      <div class="field"><label for="f-desc">Descripción</label><textarea id="f-desc" name="description" required maxlength="1000" rows="4">${escapeHtml(r.description)}</textarea><span class="err" data-err="description"></span></div>`,
    toBody: (fd) => ({
      stepNumber: Number(fd.get('stepNumber')), title: fd.get('title'), description: fd.get('description'),
      estimatedHours: fd.get('estimatedHours') ? Number(fd.get('estimatedHours')) : null,
    }),
  },
  users: {
    title: 'Usuarios',
    load: () => api('admin/users'),
    endpoint: 'admin/users',
    readonly: true,
    columns: [
      ['Usuario', (u) => `<strong>${escapeHtml(u.username)}</strong><br><small style="color:var(--muted)">${escapeHtml(u.email)}</small>`],
      ['PSN', (u) => escapeHtml(u.psnOnlineId || '—')],
      ['Rol', (u) => `<select data-role="${u.id}" aria-label="Rol de ${escapeHtml(u.username)}">
          <option value="PLAYER" ${u.role === 'PLAYER' ? 'selected' : ''}>Jugador</option>
          <option value="SUPERADMIN" ${u.role === 'SUPERADMIN' ? 'selected' : ''}>SuperAdmin</option></select>`],
      ['Estado', (u) => `<label class="toggle"><input type="checkbox" data-active="${u.id}" ${u.active ? 'checked' : ''}> Activo</label>`],
    ],
  },
};

// ---------- Render ----------
async function loadAll() {
  try {
    const [trophies, categories, roadmap, users] = await Promise.all([
      views.trophies.load(), views.categories.load(), views.roadmap.load(), views.users.load(),
    ]);
    Object.assign(data, { trophies, categories, roadmap, users });
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function render() {
  const view = views[current];
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.view === current)));
  $('#view-title').textContent = view.title;
  $('#new-btn').hidden = !!view.readonly;
  $('#stats').textContent = `${data.trophies.length} trofeos · ${data.categories.length} categorías · ${data.roadmap.length} pasos · ${data.users.length} usuarios`;
  const rows = data[current];
  if (!rows.length) {
    $('#table').innerHTML = '<p class="empty">Todavía no hay registros.</p>';
    return;
  }
  $('#table').innerHTML = `<div class="table-wrap"><table>
    <thead><tr>${view.columns.map(([h]) => `<th scope="col">${h}</th>`).join('')}<th><span class="sr-only">Acciones</span></th></tr></thead>
    <tbody>${rows.map((row) => `<tr>${view.columns.map(([, fn]) => `<td>${fn(row)}</td>`).join('')}
      <td class="actions">
        ${view.readonly ? '' : `<button class="btn btn-ghost btn-sm" data-edit="${row.id}">Editar</button>`}
        <button class="btn btn-danger btn-sm" data-delete="${row.id}">Borrar</button>
      </td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Formulario ----------
const dialog = $('#edit-dialog');
const form = $('#edit-form');
let editingId = null;

function openForm(id = null) {
  const view = views[current];
  editingId = id;
  const row = id ? data[current].find((r) => r.id === id) : undefined;
  $('#dialog-title').textContent = `${id ? 'Editar' : 'Nuevo'}: ${view.title}`;
  $('#form-fields').innerHTML = view.form(row);
  $('#form-msg').textContent = '';
  dialog.showModal();
  form.querySelector('input, select, textarea')?.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const view = views[current];
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const body = view.toBody(new FormData(form));
    await api(editingId ? `${view.endpoint}/${editingId}` : view.endpoint, { method: editingId ? 'PUT' : 'POST', body });
    dialog.close();
    toast('Guardado');
    await loadAll();
  } catch (err) {
    showFieldErrors(form, err);
    $('#form-msg').textContent = err.message;
  } finally {
    button.disabled = false;
  }
});

$('#cancel-btn').onclick = () => dialog.close();
$('#new-btn').onclick = () => openForm();

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => { current = tab.dataset.view; render(); }));

document.addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  if (edit) return openForm(Number(edit.dataset.edit));
  const del = e.target.closest('[data-delete]');
  if (del) {
    const id = Number(del.dataset.delete);
    if (!confirm('¿Borrar este registro? No se puede deshacer.')) return;
    try {
      await api(`${views[current].endpoint}/${id}`, { method: 'DELETE' });
      toast('Borrado');
      await loadAll();
    } catch (err) {
      toast(err.message, 'error');
    }
  }
});

document.addEventListener('change', async (e) => {
  const role = e.target.closest('[data-role]');
  const active = e.target.closest('[data-active]');
  if (!role && !active) return;
  const id = Number((role || active).dataset.role || (role || active).dataset.active);
  const body = role ? { role: role.value } : { active: active.checked };
  try {
    await api(`admin/users/${id}`, { method: 'PATCH', body });
    toast('Usuario actualizado');
  } catch (err) {
    toast(err.message, 'error');
  }
  await loadAll();
});

loadAll();
