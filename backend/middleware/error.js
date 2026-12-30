export function errorHandler(e, req, res, next) {
  if (e.code === 11000) return res.status(409).json({ error: 'That time or email is already taken' });
  if (e.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File must be under 5 MB' });
  const status = e.status || (['ValidationError', 'CastError'].includes(e.name) ? 400 : 500);
  if (status === 500) console.error(e);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : e.message });
}
