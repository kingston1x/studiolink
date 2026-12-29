import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Studio, Booking, Review, slotsFor, onHour } from './models.js';
import { upload, store, notify } from './extras.js';

const { JWT_SECRET, MONGO_URI, PORT = 5000 } = process.env;
if (!JWT_SECRET || !MONGO_URI) throw new Error('Set JWT_SECRET and MONGO_URI in .env');
const app = express();
app.use(cors(), express.json());

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const h = fn => (req, res) => fn(req, res).catch(e => {
  if (e.code === 11000) return res.status(409).json({ error: 'That time or email is already taken' });
  const status = e.status || (['ValidationError', 'CastError'].includes(e.name) ? 400 : 500);
  if (status === 500) console.error(e);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : e.message });
});
const auth = (...roles) => async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').slice(7), JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user?.active) return res.status(401).json({ error: 'Please log in' });
    if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
    next();
  } catch { res.status(401).json({ error: 'Please log in' }); }
};
const session = u => ({ token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '1d' }), user: { id: u.id, name: u.name, role: u.role } });

app.post('/api/register', h(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (String(password || '').length < 8) fail(400, 'Password needs at least 8 characters');
  const user = await User.create({ name, email: String(email || ''), role: role === 'owner' ? 'owner' : 'artist', password: await bcrypt.hash(String(password), 10) });
  res.json(session(user));
}));
app.post('/api/login', h(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!user?.active || !await bcrypt.compare(String(req.body.password || ''), user.password)) fail(401, 'Wrong email or password');
  res.json(session(user));
}));

app.get('/api/studios', h(async (req, res) => {
  const blocked = await User.find({ active: false }).distinct('_id');
  const all = await Studio.find({ hidden: false, owner: { $nin: blocked } }).select('-openSlots').lean();
  const reviews = await Review.find({ hidden: false }).select('studio rating comment').lean();
  const { q, service, genre, location, min, max, type } = req.query;
  const has = (text, part) => String(text || '').toLowerCase().includes(String(part || '').toLowerCase());
  res.json(all.filter(s => has(`${s.name} ${s.location} ${s.services}`, q) && has(s.services, service)
    && has(s.genres, genre) && has(s.location, location) && (!type || (s.type || 'studio') === type)
    && (!min || s.rate >= +min) && (!max || s.rate <= +max))
    .map(s => ({ ...s, reviews: reviews.filter(r => String(r.studio) === String(s._id)) })));
}));
const fields = body => Object.fromEntries(['name', 'location', 'services', 'rate', 'type', 'genres', 'equipment']
  .filter(k => body[k] !== undefined && body[k] !== '').map(k => [k, body[k]]));
const mine = async req => await Studio.findOne({ _id: req.params.id, owner: req.user._id }) || fail(404, 'Listing not found');
app.post('/api/studios', auth('owner'), h(async (req, res) => {
  res.json(await Studio.create({ ...fields(req.body), owner: req.user._id }));
}));
app.patch('/api/studios/:id', auth('owner'), h(async (req, res) => {
  const s = await mine(req);
  res.json(await s.set(fields(req.body)).save());
}));
app.post('/api/studios/:id/files', auth('owner'), upload, h(async (req, res) => {
  const s = await mine(req);
  if (!req.file) fail(400, 'Choose a photo or audio file');
  s[req.file.mimetype.startsWith('audio') ? 'audio' : 'photos'].push(await store(req.file));
  res.json(await s.save());
}));
app.post('/api/studios/:id/slots', auth('owner'), h(async (req, res) => {
  const s = await mine(req);
  const { date, from, to, open } = req.body;
  const start = new Date(`${date}T00:00:00Z`), a = Number(from), b = Number(to);
  if (isNaN(start) || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > 24 || b <= a) fail(400, 'Choose a date and valid hours');
  const times = slotsFor(new Date(+start + a * 36e5), b - a).map(t => new Date(t));
  await Studio.updateOne({ _id: s._id }, open ? { $addToSet: { openSlots: { $each: times } } } : { $pull: { openSlots: { $in: times } } });
  res.json({ ok: true });
}));
app.get('/api/studios/:id/availability', h(async (req, res) => {
  const s = await Studio.findById(req.params.id).lean();
  const taken = await Booking.find({ studio: req.params.id, active: true }).distinct('slots');
  res.json((s?.openSlots || []).map(d => d.toISOString())
    .filter(t => t.startsWith(String(req.query.date)) && new Date(t) > new Date()).sort()
    .map(t => ({ hour: +t.slice(11, 13), taken: taken.includes(t) })));
}));
app.post('/api/bookings/:id/review', auth('artist'), h(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, artist: req.user._id, status: 'completed' });
  if (!b) fail(400, 'Only completed sessions can be rated');
  if (await Review.exists({ booking: b._id })) fail(400, 'You already rated this session');
  await Review.create({ booking: b._id, studio: b.studio, artist: req.user._id, rating: req.body.rating, comment: req.body.comment });
  res.json({ ok: true });
}));

app.post('/api/bookings', auth('artist'), h(async (req, res) => {
  const studio = await Studio.findOne({ _id: String(req.body.studio), hidden: false });
  if (!studio || !await User.exists({ _id: studio.owner, active: true })) fail(404, 'Studio not found');
  const start = new Date(req.body.start), hours = Number(req.body.hours);
  if (!(start > new Date()) || !onHour(start) || !Number.isInteger(hours) || hours < 1 || hours > 24) fail(400, 'Choose a future time, on the hour');
  const slots = slotsFor(start, hours), open = new Set(studio.openSlots.map(d => d.toISOString()));
  if (!slots.every(t => open.has(t))) fail(400, 'Those hours are not open for booking');
  const b = await Booking.create({ studio: studio._id, artist: req.user._id, start, hours, slots, amount: hours * studio.rate });
  await notify([studio.owner, req.user._id], `Booking requested: ${studio.name}, ${start.toUTCString()}`);
  res.json(b);
}));
const scope = async user => user.role === 'admin' ? {} : user.role === 'artist' ? { artist: user._id }
  : { studio: { $in: await Studio.find({ owner: user._id }).distinct('_id') } };
app.get('/api/bookings', auth(), h(async (req, res) => {
  res.json(await Booking.find(await scope(req.user)).populate('studio', 'name').populate('artist', 'name').sort({ start: -1 }));
}));
app.patch('/api/bookings/:id', auth(), h(async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, ...await scope(req.user) });
  if (!b) fail(404, 'Booking not found');
  const { status } = req.body, owner = req.user.role === 'owner';
  const ok = (status === 'confirmed' && owner && b.status === 'pending')
    || (status === 'completed' && owner && b.status === 'confirmed' && b.start < new Date())
    || (status === 'cancelled' && ['pending', 'confirmed'].includes(b.status));
  if (!ok) fail(400, 'That change is not allowed yet');
  Object.assign(b, { status, active: status !== 'cancelled' });
  await b.save();
  const s = await Studio.findById(b.studio);
  await notify([b.artist, s.owner], `Booking ${status}: ${s.name}, ${b.start.toUTCString()}`);
  res.json(b);
}));

app.get('/api/reports', auth('owner', 'admin'), h(async (req, res) => {
  const match = await scope(req.user);
  const { from, to } = req.query;
  if (from || to) match.start = {
    ...(from && { $gte: new Date(`${from}T00:00:00Z`) }),
    ...(to && { $lte: new Date(`${to}T23:59:59Z`) })
  };
  const done = f => ({ $sum: { $cond: [{ $eq: ['$status', 'completed'] }, f, 0] } });
  const months = await Booking.aggregate([
    { $match: match },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$start' } }, bookings: { $sum: 1 }, completed: done(1),
      cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }, revenue: done('$amount') } },
    { $sort: { _id: 1 } }
  ]);
  res.json(months);
}));

app.get('/api/admin', auth('admin'), h(async (req, res) => res.json({
  users: await User.find().select('name email role active'),
  studios: await Studio.find().select('name location hidden'),
  reviews: await Review.find().select('rating comment hidden').populate('studio', 'name')
})));
app.patch('/api/admin/users/:id', auth('admin'), h(async (req, res) => {
  if (req.params.id === req.user.id) fail(400, 'You cannot suspend yourself');
  await User.findByIdAndUpdate(req.params.id, { active: req.body.active === true });
  res.json({ ok: true });
}));
app.patch('/api/admin/studios/:id', auth('admin'), h(async (req, res) => {
  await Studio.findByIdAndUpdate(req.params.id, { hidden: req.body.hidden === true });
  res.json({ ok: true });
}));

app.patch('/api/admin/reviews/:id', auth('admin'), h(async (req, res) => {
  await Review.findByIdAndUpdate(req.params.id, { hidden: req.body.hidden === true });
  res.json({ ok: true });
}));
app.use(express.static(fileURLToPath(new URL('../frontend/dist', import.meta.url))));
app.use((e, req, res, next) => res.status(400).json({ error: e.code === 'LIMIT_FILE_SIZE' ? 'File must be under 5 MB' : 'Bad request' }));

await mongoose.connect(MONGO_URI);
await Review.init();
await Booking.init();
app.listen(PORT, () => console.log(`API on ${PORT}`));
