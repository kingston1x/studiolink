import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Studio, Booking, slotsFor } from './models.js';

if (!/localhost|127\.0\.0\.1/.test(process.env.MONGO_URI) || process.env.NODE_ENV === 'production')
  throw new Error('Seeding wipes data, so it only runs on a local database');
await mongoose.connect(process.env.MONGO_URI);
await mongoose.connection.dropDatabase(); // wipes the database
await Booking.init();
const password = await bcrypt.hash('password123', 10);
const [, owner, artist] = await User.create(['admin', 'owner', 'artist'].map(role =>
  ({ name: `Demo ${role}`, email: `${role}@studiolink.gm`, role, password })));
const studio = await Studio.create({ owner: owner._id, name: 'Demo Studio', location: 'Kololi', services: 'recording, mixing, mastering', rate: 500, genres: 'afrobeats, mbalax, hip hop',
  openSlots: Array.from({ length: 30 }, (_, d) => Array.from({ length: 12 }, (_, i) =>
    new Date(Date.now() - (Date.now() % 864e5) + (d * 24 + 9 + i) * 36e5))).flat() });
for (let i = 1; i <= 8; i++) {
  const start = new Date(Date.UTC(2026, 8 + (i % 4), i * 3, 14));
  const status = i === 4 ? 'cancelled' : 'completed';
  await Booking.create({ studio: studio._id, artist: artist._id, start, hours: 2, slots: slotsFor(start, 2), amount: 1000, status, active: status !== 'cancelled' });
}
console.log('Seeded');
await mongoose.disconnect();
