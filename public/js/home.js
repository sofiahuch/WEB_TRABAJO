import { api, el, stars, posterImage, renderHeader, showMessage, hideMessage, TYPE_LABELS } from './common.js';

const grid = document.getElementById('grid');
const pagination = document.getElementById('pagination');
const message = document.getElementById('message');
const form = document.getElementById('filters');
const qInput = document.getElementById('q');
const typeSelect = document.getElementById('type');
const catalogueCount = document.getElementById('catalogue-count');

let page = 1;

function card(item) {
  const poster = posterImage(item, 'card-poster');
  return el(
    'a',
    { class: `card${poster ? ' has-poster' : ''}`, href: `/item.html?id=${item.id}` },
    poster,
    el('div', { class: 'card-body' },
      el('span', { class: 'badge' }, TYPE_LABELS[item.type] || item.type),
      el('h3', {}, item.title),
      el('div', { class: 'meta' }, [item.creator, item.year].filter(Boolean).join(' · ')),
      el('div', { class: 'desc' }, item.description ? truncate(item.description, 110) : ''),
      el(
        'div',
        { class: 'rating-line' },
        stars(item.avg_rating),
        item.review_count > 0 ? `${item.avg_rating.toFixed(1)} (${item.review_count})` : 'Sin reseñas',
      ),
      el('span', { class: 'card-link' }, 'Ver reseñas'),
    ),
  );
}

function truncate(text, max) {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

async function load() {
  hideMessage(message);
  const params = new URLSearchParams({ page, limit: 12 });
  if (qInput.value.trim()) params.set('q', qInput.value.trim());
  if (typeSelect.value) params.set('type', typeSelect.value);

  try {
    const res = await api(`/items?${params}`);
    catalogueCount.textContent = `${res.pagination.total} ${res.pagination.total === 1 ? 'obra' : 'obras'}`;
    grid.replaceChildren();
    if (res.data.length === 0) {
      grid.append(el('p', { class: 'empty' }, 'No se han encontrado resultados.'));
    } else {
      res.data.forEach((item) => grid.append(card(item)));
    }
    renderPagination(res.pagination);
  } catch (err) {
    catalogueCount.textContent = '';
    showMessage(message, err.message, 'error', err.details);
  }
}

function renderPagination({ page: current, pages }) {
  pagination.replaceChildren();
  if (pages <= 1) return;

  const prev = el('button', { class: 'btn secondary small', type: 'button', disabled: current <= 1 ? '' : null }, 'Anterior');
  const next = el('button', { class: 'btn secondary small', type: 'button', disabled: current >= pages ? '' : null }, 'Siguiente');
  prev.addEventListener('click', () => { page -= 1; load(); });
  next.addEventListener('click', () => { page += 1; load(); });
  pagination.append(prev, `Página ${current} de ${pages}`, next);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  page = 1;
  load();
});
typeSelect.addEventListener('change', () => { page = 1; load(); });

renderHeader();
load();
