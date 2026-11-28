import { Router } from 'express';
import { body, param } from 'express-validator';
import * as users from '../controllers/users.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// Todo este router es solo para administradores
router.use(authenticate, requireRole('admin'));

router.get('/', users.list);
router.patch(
  '/:id/role',
  param('id').isInt({ min: 1 }).toInt().withMessage('id inválido'),
  body('role').isIn(['user', 'admin']).withMessage('rol inválido'),
  validate,
  users.updateRole,
);

export default router;
