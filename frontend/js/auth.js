// Inicio de sesión y registro
if (Session.token) location.replace(Session.isAdmin ? 'admin.html' : './');

const params = new URLSearchParams(location.search);
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

if (params.has('expired')) {
  document.getElementById('login-msg').textContent = 'Tu sesión expiró, vuelve a entrar';
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => selectTab(tab.dataset.tab));
});

function selectTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
  loginForm.hidden = name !== 'login';
  registerForm.hidden = name !== 'register';
  (name === 'login' ? loginForm : registerForm).querySelector('input').focus();
}
if (params.get('tab') === 'register') selectTab('register');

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
    location.replace(res.user.role === 'SUPERADMIN' ? 'admin.html' : './');
  } catch (err) {
    showFieldErrors(form, err);
    msg.className = 'form-msg error';
    msg.textContent = err.message;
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
  if (registerForm.password.value !== registerForm.confirm.value) {
    document.querySelector('[data-err="confirm"]').textContent = 'Las contraseñas no coinciden';
    return;
  }
  submit(registerForm, 'auth/register', 'register-msg');
});
