// Detalle de un trofeo: guía y consejos de la comunidad
const $ = (sel) => document.querySelector(sel);
const trophyId = Number(new URLSearchParams(location.search).get('id'));
const MAX_BODY = 2000;
const MAX_IMAGE = 4 * 1024 * 1024;

const state = { trophy: null, earned: false, comments: [], sort: 'helpful', reveal: false, image: null };

async function load() {
  renderTopbar($('#topbar'));
  if (!trophyId) return notFound();
  try {
    state.trophy = await api(`trophies/${trophyId}`);
  } catch (err) {
    const cached = JSON.parse(localStorage.getItem('platinum.cache') || 'null')?.trophies?.find((t) => t.id === trophyId);
    if (!cached) return notFound(err.status === 404 ? null : err.message);
    state.trophy = cached;
  }
  if (Session.token) {
    try {
      state.earned = (await api('progress')).earnedIds.includes(trophyId);
    } catch {
      state.earned = JSON.parse(localStorage.getItem('platinum.progress') || '[]').includes(trophyId);
    }
  }
  document.title = `${state.trophy.name} · VI Platinum`;
  renderTrophy();
  renderComposer();
  loadComments();
}

function notFound(message) {
  $('#content').innerHTML = `<p class="empty">${escapeHtml(message || 'Este trofeo no existe o fue eliminado.')}</p>
    <p style="text-align:center"><a class="btn btn-secondary btn-sm" href="./">Ver todos los trofeos</a></p>`;
}

const spoilerHidden = () => state.trophy.hidden && !state.earned && !state.reveal;

// ---------- Cabecera y guía ----------
function renderTrophy() {
  const t = state.trophy;
  $('#head').innerHTML = `
    <div>
      <span class="grade ${t.grade}">${GRADE_LABEL[t.grade]}</span>
      <h1>${escapeHtml(t.name)}</h1>
      <p class="desc">${spoilerHidden() ? '<span class="spoiler-text">Descripción oculta para evitar spoilers.</span>' : escapeHtml(t.description)}</p>
      <div class="badges">
        ${t.categoryName ? `<span class="badge">${escapeHtml(t.categoryName)}</span>` : ''}
        ${t.roadmapStepNumber ? `<span class="badge">Paso ${t.roadmapStepNumber} de la ruta</span>` : ''}
        ${t.hidden ? '<span class="badge">Oculto</span>' : ''}
        ${t.missable ? '<span class="badge warn">Perdible</span>' : ''}
      </div>
    </div>
    <button class="btn btn-secondary earn-btn" id="earn-btn" aria-pressed="${state.earned}">
      ${icon('check')} ${state.earned ? 'Obtenido' : 'Marcar como obtenido'}
    </button>`;

  if (spoilerHidden()) {
    $('#guide').innerHTML = `<h2>Guía</h2>
      <div class="spoiler-box">Este trofeo está oculto en el juego y su guía revela parte de la historia.
        <div><button class="btn btn-secondary btn-sm" id="reveal-btn">${icon('eye')} Mostrar de todos modos</button></div>
      </div>`;
    return;
  }
  const hasGuide = Boolean(t.guide);
  $('#guide').innerHTML = `<h2>Guía</h2>
    ${hasGuide ? `<div class="prose">${escapeHtml(t.guide)}</div>` : ''}
    ${t.tip ? `<div class="callout">${icon('bulb')}<span>${escapeHtml(t.tip)}</span></div>` : ''}
    ${!hasGuide && !t.tip ? '<p class="muted" style="font-size:14px">Todavía no hay una guía escrita. Revisa los consejos de la comunidad.</p>' : ''}`;
}

// ---------- Comentarios ----------
async function loadComments() {
  try {
    state.comments = await api(`trophies/${trophyId}/comments`);
  } catch (err) {
    $('#comments').innerHTML = `<p class="empty">${escapeHtml(err.message)}</p>`;
    return;
  }
  renderComments();
}

function sorted() {
  const list = [...state.comments];
  if (state.sort === 'helpful') list.sort((a, b) => b.helpful - a.helpful || new Date(b.createdAt) - new Date(a.createdAt));
  else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return list;
}

function renderComments() {
  const n = state.comments.length;
  $('#comment-count').textContent = n ? `${n} ${n === 1 ? 'consejo' : 'consejos'}` : '';
  if (!n) {
    $('#comments').innerHTML = '<p class="empty">Aún no hay consejos. Sé el primero en compartir cómo lo conseguiste.</p>';
    return;
  }
  $('#comments').innerHTML = sorted().map((c) => `
    <article class="comment" id="c${c.id}">
      <span class="avatar">${escapeHtml(c.authorName.slice(0, 2))}</span>
      <div style="min-width:0">
        <div class="who">
          <strong>${escapeHtml(c.authorName)}</strong>
          ${c.authorIsAdmin ? '<span class="badge">Admin</span>' : ''}
          <span class="time" title="${new Date(c.createdAt).toLocaleString('es-MX')}">${timeAgo(c.createdAt)}</span>
        </div>
        <p class="body">${escapeHtml(c.body)}</p>
        ${c.imageUrl ? `<button class="shot" data-zoom="${escapeHtml(c.imageUrl)}" aria-label="Ampliar imagen" style="padding:0">
            <img src="${escapeHtml(c.imageUrl)}" alt="Imagen compartida por ${escapeHtml(c.authorName)}" loading="lazy"></button>` : ''}
        <div class="actions">
          <button class="btn btn-ghost btn-sm vote" data-vote="${c.id}" aria-pressed="${c.votedByMe}"
            ${Session.user?.id === c.authorId ? 'disabled title="No puedes votar tu propio consejo"' : ''}>
            ${icon('thumb')} Útil${c.helpful ? ` · ${c.helpful}` : ''}
          </button>
          ${c.canDelete ? `<button class="btn btn-ghost btn-sm" data-delete="${c.id}">${icon('trash')} Eliminar</button>` : ''}
        </div>
      </div>
    </article>`).join('');
}

function renderComposer() {
  if (!Session.token) {
    $('#composer').innerHTML = `<div class="card login-prompt">
      <span>Inicia sesión para compartir tus consejos y capturas.</span>
      <a class="btn btn-secondary btn-sm" href="login.html?next=${encodeURIComponent(`trophy.html?id=${trophyId}`)}">Iniciar sesión</a>
    </div>`;
    return;
  }
  $('#composer').innerHTML = `<form class="card composer" id="comment-form" novalidate>
    <label class="sr-only" for="c-body">Tu consejo</label>
    <textarea class="textarea" id="c-body" name="body" maxlength="${MAX_BODY}" placeholder="Comparte cómo lo conseguiste, una ruta o un truco…"></textarea>
    <div id="preview"></div>
    <div class="bar-actions">
      <div class="left">
        <label class="btn btn-ghost btn-sm" for="c-image" style="margin-left:-.4rem">${icon('image')} Imagen</label>
        <input id="c-image" type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden>
        <span id="c-count" class="mono">0/${MAX_BODY}</span>
      </div>
      <button class="btn btn-primary btn-sm" type="submit" disabled>Publicar</button>
    </div>
  </form>`;

  const form = $('#comment-form');
  const body = $('#c-body');
  const submit = form.querySelector('button[type="submit"]');
  const refresh = () => {
    $('#c-count').textContent = `${body.value.length}/${MAX_BODY}`;
    submit.disabled = body.value.trim().length < 2;
  };
  body.addEventListener('input', () => {
    body.style.height = 'auto';
    body.style.height = `${body.scrollHeight}px`;
    refresh();
  });

  $('#c-image').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) return toast('Usa una imagen PNG, JPG, GIF o WEBP', 'error');
    if (file.size > MAX_IMAGE) return toast('La imagen pesa más de 4 MB', 'error');
    state.image = file;
    const url = URL.createObjectURL(file);
    $('#preview').innerHTML = `<div class="preview"><img src="${url}" alt="Vista previa"><button type="button" id="rm-image" aria-label="Quitar imagen">${icon('x')}</button></div>`;
    $('#rm-image').onclick = () => { state.image = null; $('#preview').innerHTML = ''; URL.revokeObjectURL(url); };
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return toast('Sin conexión: no se puede publicar', 'error');
    const data = new FormData();
    data.append('body', body.value.trim());
    if (state.image) data.append('image', state.image);
    submit.disabled = true;
    submit.textContent = 'Publicando…';
    try {
      const created = await api(`trophies/${trophyId}/comments`, { method: 'POST', body: data });
      state.comments.unshift(created);
      state.image = null;
      form.reset();
      body.style.height = '';
      $('#preview').innerHTML = '';
      state.sort = 'recent';
      $('#c-sort').value = 'recent';
      $('#c-sort').refresh?.();
      renderComments();
      toast('Consejo publicado');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      submit.textContent = 'Publicar';
      refresh();
    }
  });
}

// ---------- Eventos ----------
document.addEventListener('click', async (e) => {
  if (e.target.closest('#reveal-btn')) {
    state.reveal = true;
    return renderTrophy();
  }

  if (e.target.closest('#earn-btn')) {
    if (!Session.token) return toast('Inicia sesión para guardar tu progreso', 'error');
    if (!navigator.onLine) return toast('Sin conexión: no se puede guardar el progreso', 'error');
    try {
      const res = await api(`progress/${trophyId}`, { method: state.earned ? 'DELETE' : 'PUT' });
      state.earned = res.earnedIds.includes(trophyId);
      localStorage.setItem('platinum.progress', JSON.stringify(res.earnedIds));
      renderTrophy();
      toast(state.earned ? 'Marcado como obtenido' : 'Marcado como pendiente');
    } catch (err) { toast(err.message, 'error'); }
    return;
  }

  const vote = e.target.closest('[data-vote]');
  if (vote) {
    if (!Session.token) return toast('Inicia sesión para votar', 'error');
    try {
      const id = Number(vote.dataset.vote);
      const res = await api(`comments/${id}/vote`, { method: 'POST' });
      Object.assign(state.comments.find((c) => c.id === id), { helpful: res.helpful, votedByMe: res.votedByMe });
      renderComments();
    } catch (err) { toast(err.message, 'error'); }
    return;
  }

  const del = e.target.closest('[data-delete]');
  if (del) {
    if (!confirm('¿Eliminar este consejo?')) return;
    try {
      const id = Number(del.dataset.delete);
      await api(`comments/${id}`, { method: 'DELETE' });
      state.comments = state.comments.filter((c) => c.id !== id);
      renderComments();
      toast('Consejo eliminado');
    } catch (err) { toast(err.message, 'error'); }
    return;
  }

  const zoom = e.target.closest('[data-zoom]');
  if (zoom) {
    $('#lightbox img').src = zoom.dataset.zoom;
    $('#lightbox').showModal();
    return;
  }
  if (e.target.closest('#lightbox')) $('#lightbox').close();
});

$('#c-sort').addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderComments();
});
enhanceSelects($('.community .head'));

load();
