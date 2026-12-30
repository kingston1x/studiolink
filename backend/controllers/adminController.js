import * as admin from '../services/adminService.js';
export const overview = () => admin.overview();
export const setUser = req => admin.setUser(req.params.id, req.body, req.user);
export const setStudio = req => admin.setStudio(req.params.id, req.body);
export const setReview = req => admin.setReview(req.params.id, req.body);
export const reports = req => admin.reports(req.query, req.user);
