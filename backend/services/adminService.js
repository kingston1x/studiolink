import { User, Studio, Booking, Review } from '../models.js';
import { scope } from './bookingService.js';
import { fail } from '../utils/http.js';

export async function overview() {
  return {
    users: await User.find().select('name email role active'),
    studios: await Studio.find({ deleted: { $ne: true } }).select('name location hidden'),
    reviews: await Review.find().select('rating comment hidden').populate('studio', 'name')
  };
}
export async function setUser(id, { active }, me) {
  if (id === me.id) fail(400, 'You cannot suspend yourself');
  await User.findByIdAndUpdate(id, { active: active === true });
}
export async function setStudio(id, { hidden }) { await Studio.findByIdAndUpdate(id, { hidden: hidden === true }); }
export async function setReview(id, { hidden }) { await Review.findByIdAndUpdate(id, { hidden: hidden === true }); }

export async function reports({ from, to }, user) {
  const match = await scope(user);
  if (from || to) match.start = {
    ...(from && { $gte: new Date(`${from}T00:00:00Z`) }),
    ...(to && { $lte: new Date(`${to}T23:59:59Z`) })
  };
  const done = f => ({ $sum: { $cond: [{ $eq: ['$status', 'completed'] }, f, 0] } });
  return Booking.aggregate([
    { $match: match },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$start' } }, bookings: { $sum: 1 }, completed: done(1),
      cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }, revenue: done('$amount') } },
    { $sort: { _id: 1 } }
  ]);
}
