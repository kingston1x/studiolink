export const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
// Wraps a controller: sends what it returns and passes errors to the error handler.
export const handle = fn => (req, res, next) => fn(req).then(data => res.json(data ?? { ok: true })).catch(next);
