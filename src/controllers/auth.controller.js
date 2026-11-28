import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as User from '../models/user.js';
import { AppError } from '../middlewares/errors.js';
import { COOKIE_NAME, cookieOptions } from '../middlewares/auth.js';

const SALT_ROUNDS = 12;
// Hash ficticio para igualar tiempos de respuesta cuando el email no existe
const DUMMY_HASH = bcrypt.hashSync('dummy-password', SALT_ROUNDS);

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

export async function register(req, res) {
  const { username, email, password } = req.body;
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ username, email, password_hash });
  issueSession(res, user);
  res.status(201).json({ data: user, message: 'Usuario registrado correctamente', error: null });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  // Mismo mensaje si falla el email o la contraseña (no revelamos qué usuarios existen)
  if (!user || !ok) throw new AppError(401, 'Credenciales inválidas');

  issueSession(res, user);
  const { password_hash, ...publicUser } = user;
  res.json({ data: publicUser, message: 'Sesión iniciada', error: null });
}

export function logout(req, res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ data: null, message: 'Sesión cerrada', error: null });
}

export function me(req, res) {
  res.json({ data: req.user, message: null, error: null });
}
