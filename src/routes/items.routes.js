import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as items from '../controllers/items.controller.js';
import * as reviews from '../controllers/reviews.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();
const TYPES = ['movie', 'book', 'series', 'game', 'other'];

const idParam = param('id').isInt({ min: 1 }).toInt().withMessage('id inválido');

const itemBody = [
  body('title').isString().trim().isLength({ min: 1, max: 200 }).withMessage('título requerido (máx. 200)'),
  body('type').isIn(TYPES).withMessage(`debe ser uno de: ${TYPES.join(', ')}`),
  body('creator').isString().trim().isLength({ min: 1, max: 200 }).withMessage('autor/director requerido (máx. 200)'),
  body('year').optional({ values: 'null' }).isInt({ min: -3000, max: 2100 }).toInt().withMessage('año inválido'),
  body('description').optional({ values: 'null' }).isString().trim().isLength({ max: 2000 }),
  body('poster_url').optional({ values: 'null' }).isString().bail().trim().isLength({ max: 1000 }).bail()
    .custom((value) => {
      if (value === '' || /^\/images\/posters\/[A-Za-z0-9_-]+\.(jpe?g|png|webp)$/.test(value)) return true;
      try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password;
      } catch {
        return false;
      }
    }).withMessage('el cartel debe ser una ruta de /images/posters/ o un enlace HTTPS'),
];

const reviewBody = [
  body('rating').isInt({ min: 1, max: 5 }).toInt().withMessage('la puntuación debe ser de 1 a 5'),
  body('comment').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('comentario requerido (máx. 2000)'),
];

// Catálogo (público)
router.get(
  '/',
  query('type').optional().isIn(TYPES),
  query('q').optional().isString().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validate,
  items.list,
);
router.get('/:id', idParam, validate, items.get);

// Gestión del catálogo (solo admin)
router.post('/', authenticate, requireRole('admin'), itemBody, validate, items.create);
router.put('/:id', authenticate, requireRole('admin'), idParam, itemBody, validate, items.update);
router.delete('/:id', authenticate, requireRole('admin'), idParam, validate, items.remove);

// Reseñas de un elemento
router.get('/:id/reviews', idParam, validate, reviews.listByItem);
router.post('/:id/reviews', authenticate, idParam, reviewBody, validate, reviews.create);

export default router;
