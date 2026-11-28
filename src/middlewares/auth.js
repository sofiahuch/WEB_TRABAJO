import jwt from 'jsonwebtoken';
import { AppError } from './errors.js';
import * as User from '../models/user.js';

export const COOKIE_NAME = 'token';

export function cookieOptions() {
  return {
    httpOnly: true, // no accesible desde JavaScript (mitiga XSS)
    secure: process.env.COOKIE_SECURE === 'true', // solo HTTPS en producción
    sameSite: 'strict', // mitiga CSRF
    maxAge: 2 * 60 * 60 * 1000,
  };
}

// Autenticación: lee el JWT de la cookie y carga el usuario desde la BBDD,
// de modo que un cambio de rol o un borrado de usuario surte efecto al instante.
export async function authenticate(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new AppError(401, 'Autenticación requerida');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'Sesión inválida o caducada');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'Sesión inválida o caducada');

  req.user = { id: user.id, username: user.username, email: user.email, role: user.role };
  next();
}

// Autorización RBAC: solo los roles indicados pueden continuar
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, 'No tienes permisos para realizar esta acción');
    }
    next();
  };
}
