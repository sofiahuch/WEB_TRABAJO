import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import * as ctrl from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// Limita intentos para dificultar la fuerza bruta
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, message: null, error: { code: 429, message: 'Demasiados intentos, inténtalo más tarde' } },
});

router.post(
  '/register',
  authLimiter,
  body('username')
    .isString().trim()
    .isLength({ min: 3, max: 30 }).withMessage('debe tener entre 3 y 30 caracteres')
    .matches(/^[\w.-]+$/).withMessage('solo letras, números, _ . -'),
  body('email')
    .isEmail().withMessage('email inválido')
    .normalizeEmail()
    .isLength({ max: 255 }).withMessage('email demasiado largo'),
  body('password')
    .isString()
    .isLength({ min: 8, max: 72 }).withMessage('debe tener entre 8 y 72 caracteres')
    .matches(/[A-Za-z]/).withMessage('debe contener al menos una letra')
    .matches(/\d/).withMessage('debe contener al menos un número'),
  validate,
  ctrl.register,
);

router.post(
  '/login',
  authLimiter,
  body('email').isEmail().normalizeEmail().withMessage('email inválido'),
  body('password').isString().notEmpty().isLength({ max: 72 }).withMessage('contraseña requerida'),
  validate,
  ctrl.login,
);

router.post('/logout', ctrl.logout);
router.get('/me', authenticate, ctrl.me);

export default router;
