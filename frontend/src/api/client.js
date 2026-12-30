export async function request(path, method = 'GET', body) {
  const file = body instanceof FormData;
  const token = sessionStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    headers: { ...(body && !file && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: file ? body : body && JSON.stringify(body)
  });
  if (res.status === 401 && token) { sessionStorage.clear(); location.assign('/login'); }
  const data = await res.json().catch(() => ({ error: 'The server is not responding. Try again in a minute.' }));
  if (!res.ok || data.error) throw new Error(data.error || 'Request failed');
  return data;
}
