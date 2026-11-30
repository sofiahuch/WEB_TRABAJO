import * as User from '../models/user.js';
import { AppError } from '../middlewares/errors.js';

export async function list(req, res) {
  res.json({ data: await User.list(), message: null, error: null });
}

export async function updateRole(req, res) {
  const id = Number(req.params.id);
  const { role } = req.body;

  const target = await User.findById(id);
  if (!target) throw new AppError(404, 'Usuario no encontrado');

  // Evita dejar la aplicación sin administradores
  if (target.role === 'admin' && role !== 'admin' && (await User.countAdmins()) <= 1) {
    throw new AppError(409, 'Debe existir al menos un administrador');
  }

  const user = await User.updateRole(id, role);
  res.json({ data: user, message: 'Rol actualizado', error: null });
}
