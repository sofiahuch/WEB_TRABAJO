// Utilidades compartidas por todas las páginas.
// IMPORTANTE: nunca usamos innerHTML con datos de usuario; todo se inserta con textContent (anti-XSS).

export const TYPE_LABELS = {
  movie: 'Película',
  book: 'Libro',
  series: 'Serie',
  game: 'Videojuego',
  other: 'Otro',
};

/** Llamada a la API. Lanza Error con .details si la respuesta no es 2xx. */
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api/v1${path}`, {
    method,
    credentials: 'same-origin', // envía la cookie HttpOnly con el JWT
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* sin cuerpo JSON */
  }

  if (!res.ok) {
    const err = new Error(payload?.error?.message || 'Error inesperado');
    err.status = res.status;
    err.details = payload?.error?.details || [];
    throw err;
  }
  return payload;
}

/** Crea un elemento DOM: el(tag, {class, href, ...}, ...hijos). Los hijos string se insertan como texto. */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function posterImage(item, className) {
  if (!item.poster_url) return null;
  const local = /^\/images\/posters\/[A-Za-z0-9_-]+\.(jpe?g|png|webp)$/.test(item.poster_url);
  try {
    const url = new URL(item.poster_url, window.location.origin);
    if (!local && (url.protocol !== 'https:' || url.username || url.password)) return null;
  } catch {
    return null;
  }
  const label = item.type === 'movie' || item.type === 'series' ? 'Cartel' : 'Portada';
  const img = el('img', {
    class: className, src: item.poster_url, alt: `${label} de ${item.title}`,
    loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer',
  });
  img.addEventListener('error', () => {
    img.closest('.card')?.classList.remove('has-poster');
    img.remove();
  });
  return img;
}

/** Estrellas de 0 a 5 (acepta decimales: se redondea). */
export function stars(rating) {
  const full = Math.round(rating);
  const wrap = el('span', { class: 'stars', 'aria-label': `${rating} de 5` });
  wrap.append('★'.repeat(full));
  wrap.append(el('span', { class: 'off' }, '★'.repeat(5 - full)));
  return wrap;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Muestra un mensaje (error o ok) dentro de un contenedor .alert */
export function showMessage(box, text, kind = 'error', details = []) {
  box.className = `alert ${kind}`;
  box.replaceChildren(text);
  if (details.length) {
    const ul = el('ul');
    details.forEach((d) => ul.append(el('li', {}, d)));
    box.append(ul);
  }
}

export function hideMessage(box) {
  box.className = 'alert hidden';
  box.replaceChildren();
}

/** Carga el usuario actual (o null si no hay sesión) */
export async function getCurrentUser() {
  try {
    const res = await api('/auth/me');
    return res.data;
  } catch {
    return null;
  }
}

/** Pinta la cabecera común y devuelve el usuario actual */
export async function renderHeader() {
  const user = await getCurrentUser();
  const header = document.getElementById('site-header');
  header.className = 'site-header';

  const nav = el('nav', { class: 'nav', 'aria-label': 'Principal' }, el('a', { href: '/' }, 'Catálogo'));

  if (user) {
    if (user.role === 'admin') nav.append(el('a', { href: '/admin.html' }, 'Administración'));
    nav.append(el('span', { class: 'user' }, `${user.username}${user.role === 'admin' ? ' (admin)' : ''}`));
    const logout = el('button', { class: 'btn secondary small', type: 'button' }, 'Cerrar sesión');
    logout.addEventListener('click', async () => {
      await api('/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
    nav.append(logout);
  } else {
    nav.append(el('a', { class: 'btn small', href: '/login.html' }, 'Entrar'));
  }

  nav.querySelectorAll('a').forEach((link) => {
    if (new URL(link.href).pathname === window.location.pathname) {
      link.setAttribute('aria-current', 'page');
    }
  });

  header.replaceChildren(el('a', { class: 'brand', href: '/' }, 'Reseñas', el('span', {}, '.')), nav);
  return user;
}
