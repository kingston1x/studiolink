import * as auth from '../services/authService.js';
export const register = req => auth.register(req.body);
export const login = req => auth.login(req.body);
