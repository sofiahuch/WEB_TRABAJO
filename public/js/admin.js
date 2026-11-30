import { api, el, renderHeader, showMessage, hideMessage, TYPE_LABELS } from './common.js';

const message = document.getElementById('message');
const form = document.getElementById('item-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const itemsBody = document.getElementById('items-body');
const usersBody = document.getElementById('users-body');

const fields = {
  title: document.getElementById('title'),
  type: document.getElementById('type'),
  creator: document.getElementById('creator'),
  year: document.getElementById('year'),
  description: document.getElementById('description'),
  poster_url: document.getElementById('poster_url'),
};

let editingId = null;
let me = null;

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Nuevo elemento';
  submitBtn.textContent = 'Crear';
  cancelBtn.classList.add('hidden');
}

function startEdit(item) {
  editingId = item.id;
  fields.title.value = item.title;
  fields.type.value = item.type;
  fields.creator.value = item.creator;
  fields.year.value = item.year ?? '';
  fields.description.value = item.description ?? '';
  fields.poster_url.value = item.poster_url ?? '';
  formTitle.textContent = `Editar: ${item.title}`;
  submitBtn.textContent = 'Guardar cambios';
  cancelBtn.classList.remove('hidden');
  fields.title.focus();
}

async function loadItems() {
  const all = [];
  let page = 1;
  let pages = 1;
  do {
    const res = await api(`/items?page=${page}&limit=50`);
    all.push(...res.data);
    pages = res.pagination.pages;
    page += 1;
  } while (page <= pages);

  itemsBody.replaceChildren(
    ...all.map((item) => {
      const edit = el('button', { class: 'btn secondary small', type: 'button' }, 'Editar');
      edit.addEventListener('click', () => startEdit(item));

      const del = el('button', { class: 'btn danger small', type: 'button' }, 'Borrar');
      del.addEventListener('click', async () => {
        if (!window.confirm(`¿Borrar "${item.title}" y sus ${item.review_count} reseñas? Esta acción no se puede deshacer.`)) return;
        try {
          await api(`/items/${item.id}`, { method: 'DELETE' });
          if (editingId === item.id) resetForm();
          await loadItems();
        } catch (err) {
          showMessage(message, err.message, 'error', err.details);
        }
      });

      return el(
        'tr',
        {},
        el('td', {}, el('a', { href: `/item.html?id=${item.id}` }, item.title)),
        el('td', {}, TYPE_LABELS[item.type] || item.type),
        el('td', {}, item.review_count),
        el('td', {}, el('div', { class: 'row-actions' }, edit, del)),
      );
    }),
  );
}

async function loadUsers() {
  const res = await api('/users');
  usersBody.replaceChildren(
    ...res.data.map((user) => {
      const select = el(
        'select',
        { 'aria-label': `Rol de ${user.username}` },
        ['user', 'admin'].map((r) => el('option', { value: r, selected: user.role === r ? '' : null }, r)),
      );
      select.addEventListener('change', async () => {
        hideMessage(message);
        try {
          await api(`/users/${user.id}/role`, { method: 'PATCH', body: { role: select.value } });
          showMessage(message, `Rol de ${user.username} actualizado a ${select.value}`, 'ok');
          if (user.id === me.id && select.value !== 'admin') window.location.href = '/';
        } catch (err) {
          showMessage(message, err.message, 'error', err.details);
          select.value = user.role;
        }
      });
      return el('tr', {}, el('td', {}, user.username), el('td', {}, user.email), el('td', {}, select));
    }),
  );
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMessage(message);
  const body = {
    title: fields.title.value,
    type: fields.type.value,
    creator: fields.creator.value,
    year: fields.year.value === '' ? null : Number(fields.year.value),
    description: fields.description.value || null,
    poster_url: fields.poster_url.value.trim() || null,
  };
  try {
    if (editingId) await api(`/items/${editingId}`, { method: 'PUT', body });
    else await api('/items', { method: 'POST', body });
    showMessage(message, editingId ? 'Elemento actualizado' : 'Elemento creado', 'ok');
    resetForm();
    await loadItems();
  } catch (err) {
    showMessage(message, err.message, 'error', err.details);
  }
});

cancelBtn.addEventListener('click', resetForm);

me = await renderHeader();
if (!me || me.role !== 'admin') {
  window.location.href = '/login.html';
} else {
  await Promise.all([loadItems(), loadUsers()]);
}
