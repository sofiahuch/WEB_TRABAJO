import { validationResult } from 'express-validator';
import { AppError } from './errors.js';

// Ejecuta después de las reglas de express-validator
export function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array().map((e) => `${e.path}: ${e.msg}`);
    throw new AppError(400, 'Datos de entrada inválidos', details);
  }
  next();
}
