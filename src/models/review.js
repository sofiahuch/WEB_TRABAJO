import db from '../config/db.js';

export const listByItem = (itemId) =>
  db('reviews')
    .join('users', 'users.id', 'reviews.user_id')
    .select(
      'reviews.id',
      'reviews.item_id',
      'reviews.user_id',
      'users.username',
      'reviews.rating',
      'reviews.comment',
      'reviews.created_at',
      'reviews.updated_at',
    )
    .where('reviews.item_id', itemId)
    .orderBy('reviews.created_at', 'desc');

export const findById = (id) => db('reviews').where({ id }).first();

export async function create({ user_id, item_id, rating, comment }) {
  const [review] = await db('reviews').insert({ user_id, item_id, rating, comment }).returning('*');
  return review;
}

export async function update(id, { rating, comment }) {
  const [review] = await db('reviews')
    .where({ id })
    .update({ rating, comment, updated_at: db.fn.now() })
    .returning('*');
  return review;
}

export const remove = (id) => db('reviews').where({ id }).del();
