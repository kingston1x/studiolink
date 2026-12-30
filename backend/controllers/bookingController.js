import * as bookings from '../services/bookingService.js';
export const list = req => bookings.list(req.user);
export const get = req => bookings.get(req.params.id, req.user);
export const create = req => bookings.create(req.body, req.user);
export const update = req => bookings.update(req.params.id, req.body, req.user);
export const remove = req => bookings.remove(req.params.id, req.user);
