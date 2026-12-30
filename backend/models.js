import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = r => ({ type: Schema.Types.ObjectId, ref: r, required: true });

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['artist', 'owner', 'admin'], default: 'artist' },
  active: { type: Boolean, default: true }
}));

export const Studio = model('Studio', new Schema({
  owner: ref('User'),
  name: { type: String, required: true },
  location: { type: String, required: true },
  services: { type: String, required: true },
  rate: { type: Number, required: true, min: 0 },
  openHour: { type: Number, default: 9, min: 0, max: 23 },
  closeHour: { type: Number, default: 21, min: 1, max: 24 },
  hidden: { type: Boolean, default: false },
  type: { type: String, enum: ['studio', 'producer'], default: 'studio' },
  genres: String, equipment: String,
  photos: [String], audio: [String],
  openSlots: [Date],
  deleted: { type: Boolean, default: false }
}));

const booking = new Schema({
  studio: ref('Studio'), artist: ref('User'),
  start: { type: Date, required: true },
  hours: { type: Number, required: true },
  slots: [String],
  amount: Number,
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
  active: { type: Boolean, default: true }
}, { timestamps: true });
// The database itself rejects two active bookings for the same studio hour.
booking.index({ studio: 1, slots: 1 }, { unique: true, partialFilterExpression: { active: true } });
export const Booking = model('Booking', booking);

export const Review = model('Review', new Schema({
  booking: { ...ref('Booking'), unique: true }, studio: ref('Studio'), artist: ref('User'),
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, maxlength: 500 },
  hidden: { type: Boolean, default: false }
}, { timestamps: true }));
export { slotsFor, onHour } from './lib.js';
