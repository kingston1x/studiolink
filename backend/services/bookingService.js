import { User, Studio, Booking, slotsFor, onHour } from '../models.js';
import { notify } from '../extras.js';
import { fail } from '../utils/http.js';

export const scope = async user => user.role === 'admin' ? {} : user.role === 'artist' ? { artist: user._id }
  : { studio: { $in: await Studio.find({ owner: user._id }).distinct('_id') } };
const find = async (id, user) => await Booking.findOne({ _id: id, ...await scope(user) }) || fail(404, 'Booking not found');

// Checks the listing and the requested hours, and returns the fields to save.
async function plan(studioId, startValue, hoursValue) {
  const studio = await Studio.findOne({ _id: String(studioId), hidden: false, deleted: { $ne: true } });
  if (!studio || !await User.exists({ _id: studio.owner, active: true })) fail(404, 'Studio not found');
  const start = new Date(startValue), hours = Number(hoursValue);
  if (!(start > new Date()) || !onHour(start) || !Number.isInteger(hours) || hours < 1 || hours > 24) fail(400, 'Choose a future time, on the hour');
  const slots = slotsFor(start, hours), open = new Set(studio.openSlots.map(d => d.toISOString()));
  if (!slots.every(t => open.has(t))) fail(400, 'Those hours are not open for booking');
  return { studio, data: { start, hours, slots, amount: hours * studio.rate } };
}

export const list = async user => Booking.find(await scope(user)).populate('studio', 'name').populate('artist', 'name').sort({ start: -1 });
export const get = async (id, user) => (await find(id, user)).populate([{ path: 'studio', select: 'name location rate' }, { path: 'artist', select: 'name' }]);

export async function create(body, user) {
  const { studio, data } = await plan(body.studio, body.start, body.hours);
  const b = await Booking.create({ studio: studio._id, artist: user._id, ...data });
  await notify([studio.owner, user._id], `Booking requested: ${studio.name}, ${data.start.toUTCString()}`);
  return b;
}
// Artists reschedule with { start, hours }; both sides change status with { status }.
export async function update(id, { status, start, hours }, user) {
  const b = await find(id, user);
  if (!status) {
    if (user.role !== 'artist' || b.status !== 'pending') fail(400, 'Only your pending requests can be rescheduled');
    b.set((await plan(b.studio, start ?? b.start, hours ?? b.hours)).data);
  } else {
    const owner = user.role === 'owner';
    const ok = (status === 'confirmed' && owner && b.status === 'pending')
      || (status === 'completed' && owner && b.status === 'confirmed' && b.start < new Date())
      || (status === 'cancelled' && ['pending', 'confirmed'].includes(b.status));
    if (!ok) fail(400, 'That change is not allowed yet');
    b.set({ status, active: status !== 'cancelled' });
  }
  await b.save();
  const s = await Studio.findById(b.studio);
  await notify([b.artist, s.owner], `Booking ${status || 'rescheduled'}: ${s.name}, ${b.start.toUTCString()}`);
  return b;
}
export async function remove(id, user) {
  const b = await find(id, user);
  if (b.status !== 'cancelled') fail(400, 'Only cancelled bookings can be deleted');
  await b.deleteOne();
}
