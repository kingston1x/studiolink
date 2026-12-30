import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { upload } from '../extras.js';
import { handle as h } from '../utils/http.js';
import * as account from '../controllers/authController.js';
import * as studio from '../controllers/studioController.js';
import * as booking from '../controllers/bookingController.js';
import * as review from '../controllers/reviewController.js';
import * as admin from '../controllers/adminController.js';

const r = Router();
r.post('/register', h(account.register));
r.post('/login', h(account.login));

r.route('/studios').get(h(studio.list)).post(auth('owner'), h(studio.create));
r.route('/studios/:id').get(h(studio.get)).patch(auth('owner'), h(studio.update)).delete(auth('owner'), h(studio.remove));
r.post('/studios/:id/files', auth('owner'), upload, h(studio.addFile));
r.post('/studios/:id/slots', auth('owner'), h(studio.setSlots));
r.get('/studios/:id/availability', h(studio.availability));

r.route('/bookings').get(auth(), h(booking.list)).post(auth('artist'), h(booking.create));
r.route('/bookings/:id').get(auth(), h(booking.get)).patch(auth(), h(booking.update)).delete(auth(), h(booking.remove));
r.post('/bookings/:id/review', auth('artist'), h(review.create));

r.get('/reviews', h(review.list));
r.get('/reviews/mine', auth('artist'), h(review.mine));
r.route('/reviews/:id').get(h(review.get)).patch(auth('artist'), h(review.update)).delete(auth('artist', 'admin'), h(review.remove));

r.get('/reports', auth('owner', 'admin'), h(admin.reports));
r.get('/admin', auth('admin'), h(admin.overview));
r.patch('/admin/users/:id', auth('admin'), h(admin.setUser));
r.patch('/admin/studios/:id', auth('admin'), h(admin.setStudio));
r.patch('/admin/reviews/:id', auth('admin'), h(admin.setReview));
export default r;
