import { User, Studio, Booking, Review, slotsFor } from '../models.js';
import { store } from '../extras.js';
import { fail } from '../utils/http.js';

const visible = async () => ({ hidden: false, deleted: { $ne: true }, owner: { $nin: await User.find({ active: false }).distinct('_id') } });
const fields = body => Object.fromEntries(['name', 'location', 'services', 'rate', 'type', 'genres', 'equipment']
  .filter(k => body[k] !== undefined && body[k] !== '').map(k => [k, body[k]]));
const owned = async (id, user) => await Studio.findOne({ _id: id, owner: user._id, deleted: { $ne: true } }) || fail(404, 'Listing not found');
const withReviews = async studios => {
  const reviews = await Review.find({ hidden: false, studio: { $in: studios.map(s => s._id) } }).select('studio rating comment').lean();
  return studios.map(s => ({ ...s, reviews: reviews.filter(r => String(r.studio) === String(s._id)) }));
};

export async function list({ q, service, genre, location, min, max, type }) {
  const all = await Studio.find(await visible()).select('-openSlots').lean();
  const has = (text, part) => String(text || '').toLowerCase().includes(String(part || '').toLowerCase());
  return withReviews(all.filter(s => has(`${s.name} ${s.location} ${s.services}`, q) && has(s.services, service)
    && has(s.genres, genre) && has(s.location, location) && (!type || (s.type || 'studio') === type)
    && (!min || s.rate >= +min) && (!max || s.rate <= +max)));
}
export async function get(id) {
  const s = await Studio.findOne({ ...await visible(), _id: id }).select('-openSlots').lean() || fail(404, 'Listing not found');
  return (await withReviews([s]))[0];
}
export const create = (body, user) => Studio.create({ ...fields(body), owner: user._id });
export const update = async (id, body, user) => (await owned(id, user)).set(fields(body)).save();
// Soft delete, so past bookings still count in reports.
export async function remove(id, user) {
  const s = await owned(id, user);
  if (await Booking.exists({ studio: s._id, status: { $in: ['pending', 'confirmed'] } })) fail(400, 'Cancel or complete the open bookings first');
  s.deleted = true;
  await s.save();
}
export async function addFile(id, file, user) {
  const s = await owned(id, user);
  if (!file) fail(400, 'Choose a photo or audio file');
  s[file.mimetype.startsWith('audio') ? 'audio' : 'photos'].push(await store(file));
  return s.save();
}
export async function setSlots(id, { date, from, to, open }, user) {
  const s = await owned(id, user);
  const start = new Date(`${date}T00:00:00Z`), a = Number(from), b = Number(to);
  if (isNaN(start) || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > 24 || b <= a) fail(400, 'Choose a date and valid hours');
  const times = slotsFor(new Date(+start + a * 36e5), b - a).map(t => new Date(t));
  await Studio.updateOne({ _id: s._id }, open ? { $addToSet: { openSlots: { $each: times } } } : { $pull: { openSlots: { $in: times } } });
}
export async function availability(id, date) {
  const s = await Studio.findOne({ ...await visible(), _id: id }).lean();
  const taken = await Booking.find({ studio: id, active: true }).distinct('slots');
  return (s?.openSlots || []).map(d => d.toISOString())
    .filter(t => t.startsWith(String(date)) && new Date(t) > new Date()).sort()
    .map(t => ({ hour: +t.slice(11, 13), taken: taken.includes(t) }));
}
