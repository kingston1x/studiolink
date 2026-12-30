import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models.js';
import { fail } from '../utils/http.js';

const session = u => ({ token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '1d' }), user: { id: u.id, name: u.name, role: u.role } });

export async function register({ name, email, password, role }) {
  if (String(password || '').length < 8) fail(400, 'Password needs at least 8 characters');
  return session(await User.create({ name, email: String(email || ''), role: role === 'owner' ? 'owner' : 'artist', password: await bcrypt.hash(String(password), 10) }));
}
export async function login({ email, password }) {
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user?.active || !await bcrypt.compare(String(password || ''), user.password)) fail(401, 'Wrong email or password');
  return session(user);
}
