// Inicio de sesión y registro
const params = new URLSearchParams(location.search);
const next = params.get('next');
const target = (user) => (next && /^[\w.-]+\.html(\?[\w=&-]*)?$|^\?/.test(next) ? next : user.role === 'SUPERADMIN' ? 'admin.html' : './');

if (Session.token) location.replace(target(Session.user || {}));

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const title = document.getElementById('auth-title');
const sub = document.getElementById('auth-sub');

if (params.has('expired')) {
  document.getElementById('login-msg').className = 'form-msg error';
  document.getElementById('login-msg').textContent = 'Tu sesión expiró. Vuelve a iniciar sesión.';
}

document.querySelectorAll('[data-tab]').forEach((tab) => tab.addEventListener('click', () => selectTab(tab.dataset.tab)));

function selectTab(name) {
  document.querySelectorAll('[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
  loginForm.hidden = name !== 'login';
  registerForm.hidden = name !== 'register';
  title.textContent = name === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta';
  sub.textContent = name === 'login' ? 'Continúa donde te quedaste.' : 'Guarda tu progreso y comparte consejos.';
  (name === 'login' ? loginForm : registerForm).querySelector('input').focus();
}
selectTab(params.get('tab') === 'register' ? 'register' : 'login');

async function submit(form, path, msgId) {
  const msg = document.getElementById(msgId);
  const button = form.querySelector('button[type="submit"]');
  msg.className = 'form-msg';
  msg.textContent = '';
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(form));
    delete data.confirm;
    const res = await api(path, { method: 'POST', body: data });
    Session.save(res);
    location.replace(target(res.user));
  } catch (err) {
    showFieldErrors(form, err);
    msg.className = 'form-msg error';
    msg.textContent = err.fields && Object.keys(err.fields).length ? 'Revisa los campos marcados.' : err.message;
  } finally {
    button.disabled = false;
  }
}

loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  submit(loginForm, 'auth/login', 'login-msg');
});

registerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  showFieldErrors(registerForm, {});
  if (registerForm.password.value !== registerForm.confirm.value) {
    registerForm.querySelector('[data-err="confirm"]').textContent = 'Las contraseñas no coinciden';
    return;
  }
  submit(registerForm, 'auth/register', 'register-msg');
});
