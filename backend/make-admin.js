// Creates (or promotes) an admin without deleting any data.
// Usage: node make-admin.js you@example.com YourStrongPassword
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models.js';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) throw new Error('Give an email and a password of 8+ characters');
await mongoose.connect(process.env.MONGO_URI);
await User.findOneAndUpdate({ email: email.toLowerCase() },
  { name: 'Administrator', role: 'admin', active: true, password: await bcrypt.hash(password, 10) },
  { upsert: true });
console.log('Admin ready:', email);
await mongoose.disconnect();
