import * as studios from '../services/studioService.js';
export const list = req => studios.list(req.query);
export const get = req => studios.get(req.params.id);
export const create = req => studios.create(req.body, req.user);
export const update = req => studios.update(req.params.id, req.body, req.user);
export const remove = req => studios.remove(req.params.id, req.user);
export const addFile = req => studios.addFile(req.params.id, req.file, req.user);
export const setSlots = req => studios.setSlots(req.params.id, req.body, req.user);
export const availability = req => studios.availability(req.params.id, req.query.date);
