import * as Item from '../models/item.js';
import { AppError } from '../middlewares/errors.js';

export async function list(req, res) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 12;
  const { type, q } = req.query;

  const { rows, total } = await Item.list({ type, q, page, limit });
  res.json({
    data: rows,
    message: null,
    error: null,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function get(req, res) {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError(404, 'Elemento no encontrado');
  res.json({ data: item, message: null, error: null });
}

export async function create(req, res) {
  const { title, type, creator, year, description, poster_url } = req.body;
  const item = await Item.create({ title, type, creator, year: year ?? null, description: description ?? null, poster_url: poster_url || null });
  res.status(201).json({ data: item, message: 'Elemento creado correctamente', error: null });
}

export async function update(req, res) {
  const { title, type, creator, year, description, poster_url } = req.body;
  const changes = { title, type, creator, year: year ?? null, description: description ?? null };
  if (Object.hasOwn(req.body, 'poster_url')) changes.poster_url = poster_url || null;
  const item = await Item.update(req.params.id, changes);
  if (!item) throw new AppError(404, 'Elemento no encontrado');
  res.json({ data: item, message: 'Elemento actualizado', error: null });
}

export async function remove(req, res) {
  const deleted = await Item.remove(req.params.id);
  if (!deleted) throw new AppError(404, 'Elemento no encontrado');
  res.sendStatus(204);
}
