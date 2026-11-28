import db from '../config/db.js';

// Consulta base: elemento + nota media + número de reseñas
function withStats() {
  return db('items')
    .leftJoin('reviews', 'reviews.item_id', 'items.id')
    .select(
      'items.*',
      db.raw('COALESCE(ROUND(AVG(reviews.rating)::numeric, 1), 0)::float AS avg_rating'),
      db.raw('COUNT(reviews.id)::int AS review_count'),
    )
    .groupBy('items.id');
}

export async function list({ type, q, page, limit }) {
  const query = withStats().orderBy('items.id', 'desc').limit(limit).offset((page - 1) * limit);
  const countQuery = db('items').count('* as count');

  if (type) {
    query.where('items.type', type);
    countQuery.where('type', type);
  }
  if (q) {
    // Parámetros enlazados: sin riesgo de inyección SQL
    const like = `%${q}%`;
    query.where((b) => b.whereILike('items.title', like).orWhereILike('items.creator', like));
    countQuery.where((b) => b.whereILike('title', like).orWhereILike('creator', like));
  }

  const [rows, { count }] = await Promise.all([query, countQuery.first()]);
  return { rows, total: Number(count) };
}

export const findById = (id) => withStats().where('items.id', id).first();

export async function create(data) {
  const [item] = await db('items').insert(data).returning('*');
  return item;
}

export async function update(id, data) {
  const [item] = await db('items').where({ id }).update(data).returning('*');
  return item;
}

export const remove = (id) => db('items').where({ id }).del();
