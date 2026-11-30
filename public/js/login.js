import { api, renderHeader, showMessage, hideMessage } from './common.js';

const message = document.getElementById('message');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');

function showTab(which) {
  const isLogin = which === 'login';
  loginForm.classList.toggle('hidden', !isLogin);
  registerForm.classList.toggle('hidden', isLogin);
  tabLogin.classList.toggle('active', isLogin);
  tabRegister.classList.toggle('active', !isLogin);
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  hideMessage(message);
}

tabLogin.addEventListener('click', () => showTab('login'));
tabRegister.addEventListener('click', () => showTab('register'));

async function submit(e, path, body) {
  e.preventDefault();
  hideMessage(message);
  const button = e.target.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await api(path, { method: 'POST', body });
    window.location.href = '/';
  } catch (err) {
    showMessage(message, err.message, 'error', err.details);
    button.disabled = false;
  }
}

loginForm.addEventListener('submit', (e) =>
  submit(e, '/auth/login', {
    email: document.getElementById('login-email').value,
    password: document.getElementById('login-password').value,
  }),
);

registerForm.addEventListener('submit', (e) =>
  submit(e, '/auth/register', {
    username: document.getElementById('reg-username').value,
    email: document.getElementById('reg-email').value,
    password: document.getElementById('reg-password').value,
  }),
);

const user = await renderHeader();
if (user) window.location.href = '/';
