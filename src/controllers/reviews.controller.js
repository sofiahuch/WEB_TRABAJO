import * as Review from '../models/review.js';
import * as Item from '../models/item.js';
import { AppError } from '../middlewares/errors.js';

export async function listByItem(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Elemento no encontrado');
  const reviews = await Review.listByItem(req.params.id);
  res.json({ data: reviews, message: null, error: null });
}

export async function create(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Elemento no encontrado');

  try {
    const review = await Review.create({
      user_id: req.user.id,
      item_id: item.id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    res.status(201).json({ data: review, message: 'Reseña publicada', error: null });
  } catch (err) {
    if (err.code === '23505') throw new AppError(409, 'Ya has escrito una reseña para este elemento');
    throw err;
  }
}

// Control de acceso basado en propiedad: solo el autor puede editar
export async function update(req, res) {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError(404, 'Reseña no encontrada');
  if (review.user_id !== req.user.id) throw new AppError(403, 'Solo el autor puede editar su reseña');

  const updated = await Review.update(review.id, { rating: req.body.rating, comment: req.body.comment });
  res.json({ data: updated, message: 'Reseña actualizada', error: null });
}

// El autor o un administrador (moderación) pueden borrar
export async function remove(req, res) {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError(404, 'Reseña no encontrada');
  if (review.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'No tienes permisos para borrar esta reseña');
  }
  await Review.remove(review.id);
  res.sendStatus(204);
}
