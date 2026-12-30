import * as reviews from '../services/reviewService.js';
export const list = req => reviews.list(req.query);
export const get = req => reviews.get(req.params.id);
export const mine = req => reviews.mine(req.user);
export const create = req => reviews.create(req.params.id, req.body, req.user);
export const update = req => reviews.update(req.params.id, req.body, req.user);
export const remove = req => reviews.remove(req.params.id, req.user);
