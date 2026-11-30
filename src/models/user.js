import db from '../config/db.js';

const PUBLIC_FIELDS = ['id', 'username', 'email', 'role', 'created_at'];

export const findById = (id) => db('users').select(PUBLIC_FIELDS).where({ id }).first();

// Incluye password_hash: solo para login
export const findByEmail = (email) => db('users').where({ email: email.toLowerCase() }).first();

export async function create({ username, email, password_hash }) {
  const [user] = await db('users')
    .insert({ username, email: email.toLowerCase(), password_hash, role: 'user' })
    .returning(PUBLIC_FIELDS);
  return user;
}

export const list = () => db('users').select(PUBLIC_FIELDS).orderBy('id');

export async function updateRole(id, role) {
  const [user] = await db('users').where({ id }).update({ role }).returning(PUBLIC_FIELDS);
  return user;
}

export const countAdmins = async () => {
  const { count } = await db('users').where({ role: 'admin' }).count('* as count').first();
  return Number(count);
};
