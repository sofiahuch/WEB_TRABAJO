import { api, el, stars, posterImage, formatDate, renderHeader, showMessage, hideMessage, TYPE_LABELS } from './common.js';

const content = document.getElementById('content');
const message = document.getElementById('message');
const itemId = Number(new URLSearchParams(window.location.search).get('id'));

let currentUser = null;

function itemPanel(item) {
  return el(
    'section',
    { class: 'panel' },
    el('div', { class: 'item-heading' },
      posterImage(item, 'detail-poster'),
      el('div', {},
        el('span', { class: 'badge' }, TYPE_LABELS[item.type] || item.type),
        el('h1', {}, item.title),
        el('p', { class: 'meta' }, [item.creator, item.year].filter(Boolean).join(' · ')),
      ),
    ),
    el(
      'div',
      { class: 'rating-line' },
      el('span', { class: 'big-rating' }, item.review_count ? item.avg_rating.toFixed(1) : '–'),
      el('div', {}, stars(item.avg_rating), el('div', {}, `${item.review_count} reseña${item.review_count === 1 ? '' : 's'}`)),
    ),
    item.description ? el('p', {}, item.description) : null,
  );
}

function reviewForm(existing) {
  const box = el('div', { class: 'alert hidden', role: 'alert' });
  const rating = el(
    'select',
    { id: 'rating', name: 'rating', required: '' },
    [5, 4, 3, 2, 1].map((n) => el('option', { value: n, selected: existing?.rating === n ? '' : null }, `${n} — ${'★'.repeat(n)}`)),
  );
  const comment = el('textarea', { id: 'comment', name: 'comment', required: '', maxlength: '2000', placeholder: '¿Qué te ha parecido?' });
  comment.value = existing?.comment || '';

  const submit = el('button', { class: 'btn', type: 'submit' }, existing ? 'Guardar cambios' : 'Publicar reseña');
  const form = el(
    'form',
    { id: 'review-form' },
    box,
    el('div', { class: 'field' }, el('label', { for: 'rating' }, 'Puntuación'), rating),
    el('div', { class: 'field' }, el('label', { for: 'comment' }, 'Tu reseña'), comment),
    submit,
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage(box);
    submit.disabled = true;
    const body = { rating: Number(rating.value), comment: comment.value };
    try {
      if (existing) await api(`/reviews/${existing.id}`, { method: 'PUT', body });
      else await api(`/items/${itemId}/reviews`, { method: 'POST', body });
      await load();
    } catch (err) {
      showMessage(box, err.message, 'error', err.details);
      submit.disabled = false;
    }
  });

  return el('div', { class: 'panel' }, el('h2', {}, existing ? 'Editar tu reseña' : 'Escribe tu reseña'), form);
}

function reviewItem(review) {
  const mine = currentUser && currentUser.id === review.user_id;
  const canDelete = mine || currentUser?.role === 'admin';

  const actions = el('div', { class: 'actions' });
  if (canDelete) {
    const del = el('button', { class: 'btn danger small', type: 'button' }, mine ? 'Borrar' : 'Borrar (moderación)');
    del.addEventListener('click', async () => {
      if (!window.confirm('¿Seguro que quieres borrar esta reseña?')) return;
      try {
        await api(`/reviews/${review.id}`, { method: 'DELETE' });
        await load();
      } catch (err) {
        showMessage(message, err.message, 'error', err.details);
      }
    });
    actions.append(del);
  }

  return el(
    'article',
    { class: `review${mine ? ' mine' : ''}` },
    el(
      'div',
      { class: 'head' },
      el('span', { class: 'who' }, review.username, mine ? ' (tú)' : ''),
      el('span', { class: 'when' }, formatDate(review.created_at)),
    ),
    stars(review.rating),
    el('p', {}, review.comment),
    actions.children.length ? actions : null,
  );
}

async function load() {
  hideMessage(message);
  if (!Number.isInteger(itemId) || itemId < 1) {
    showMessage(message, 'Elemento no válido');
    return;
  }

  try {
    const [itemRes, reviewsRes] = await Promise.all([api(`/items/${itemId}`), api(`/items/${itemId}/reviews`)]);
    const item = itemRes.data;
    const reviews = reviewsRes.data;
    document.title = `${item.title} · Reseñas`;

    const mineReview = currentUser ? reviews.find((r) => r.user_id === currentUser.id) : null;

    const side = el('div', {});
    side.append(itemPanel(item));
    if (currentUser?.role === 'admin') {
      side.append(el('p', {}, el('a', { class: 'btn secondary small', href: '/admin.html' }, 'Gestionar en administración')));
    }

    const list = el('section', { class: 'panel section-gap' }, el('h2', {}, `Reseñas (${reviews.length})`));
    if (reviews.length === 0) list.append(el('p', { class: 'meta' }, 'Aún no hay reseñas. ¡Sé el primero!'));
    reviews.forEach((r) => list.append(reviewItem(r)));

    const right = el('div', {});
    if (currentUser) {
      right.append(reviewForm(mineReview));
    } else {
      right.append(
        el('div', { class: 'panel' }, el('p', {}, el('a', { href: '/login.html' }, 'Inicia sesión'), ' para escribir una reseña.')),
      );
    }
    right.append(list);

    content.replaceChildren(side, right);
  } catch (err) {
    content.replaceChildren();
    showMessage(message, err.message, 'error', err.details);
  }
}

currentUser = await renderHeader();
await load();
