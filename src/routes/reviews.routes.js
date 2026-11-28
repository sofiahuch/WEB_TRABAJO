import { Router } from 'express';
import { body, param } from 'express-validator';
import * as reviews from '../controllers/reviews.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();
const idParam = param('id').isInt({ min: 1 }).toInt().withMessage('id inválido');

router.put(
  '/:id',
  authenticate,
  idParam,
  body('rating').isInt({ min: 1, max: 5 }).toInt().withMessage('la puntuación debe ser de 1 a 5'),
  body('comment').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('comentario requerido (máx. 2000)'),
  validate,
  reviews.update,
);

router.delete('/:id', authenticate, idParam, validate, reviews.remove);

export default router;
