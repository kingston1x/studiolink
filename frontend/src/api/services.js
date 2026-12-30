import { request } from './client';

export const authService = {
  login: body => request('/login', 'POST', body),
  register: body => request('/register', 'POST', body)
};
export const studioService = {
  list: filters => request('/studios?' + new URLSearchParams(filters)),
  get: id => request(`/studios/${id}`),
  create: body => request('/studios', 'POST', body),
  update: (id, body) => request(`/studios/${id}`, 'PATCH', body),
  remove: id => request(`/studios/${id}`, 'DELETE'),
  addFile: (id, form) => request(`/studios/${id}/files`, 'POST', form),
  setSlots: (id, body) => request(`/studios/${id}/slots`, 'POST', body),
  availability: (id, date) => request(`/studios/${id}/availability?date=${date}`)
};
export const bookingService = {
  list: () => request('/bookings'),
  get: id => request(`/bookings/${id}`),
  create: body => request('/bookings', 'POST', body),
  update: (id, body) => request(`/bookings/${id}`, 'PATCH', body),
  remove: id => request(`/bookings/${id}`, 'DELETE'),
  review: (id, body) => request(`/bookings/${id}/review`, 'POST', body)
};
export const reviewService = {
  list: studio => request(`/reviews?studio=${studio}`),
  mine: () => request('/reviews/mine'),
  get: id => request(`/reviews/${id}`),
  update: (id, body) => request(`/reviews/${id}`, 'PATCH', body),
  remove: id => request(`/reviews/${id}`, 'DELETE')
};
export const adminService = {
  overview: () => request('/admin'),
  setUser: (id, active) => request(`/admin/users/${id}`, 'PATCH', { active }),
  setStudio: (id, hidden) => request(`/admin/studios/${id}`, 'PATCH', { hidden }),
  setReview: (id, hidden) => request(`/admin/reviews/${id}`, 'PATCH', { hidden }),
  reports: range => request('/reports?' + new URLSearchParams(range))
};
