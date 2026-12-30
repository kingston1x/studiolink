import { Booking, Review } from '../models.js';
import { fail } from '../utils/http.js';

const own = async (id, user) => await Review.findOne({ _id: id, ...(user.role !== 'admin' && { artist: user._id }) }) || fail(404, 'Review not found');

export const list = ({ studio }) => Review.find({ hidden: false, ...(studio && { studio: String(studio) }) }).select('studio rating comment createdAt').sort({ createdAt: -1 });
export const get = async id => await Review.findOne({ _id: id, hidden: false }).select('studio rating comment createdAt') || fail(404, 'Review not found');
export const mine = user => Review.find({ artist: user._id }).populate('studio', 'name');
export async function create(bookingId, { rating, comment }, user) {
  const b = await Booking.findOne({ _id: bookingId, artist: user._id, status: 'completed' });
  if (!b) fail(400, 'Only completed sessions can be rated');
  if (await Review.exists({ booking: b._id })) fail(400, 'You already rated this session');
  return Review.create({ booking: b._id, studio: b.studio, artist: user._id, rating, comment });
}
export async function update(id, { rating, comment }, user) {
  const r = await own(id, user);
  if (rating !== undefined) r.rating = rating;
  if (comment !== undefined) r.comment = comment;
  return r.save();
}
export async function remove(id, user) { await (await own(id, user)).deleteOne(); }
