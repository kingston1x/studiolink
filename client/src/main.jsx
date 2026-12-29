import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const token = () => sessionStorage.getItem('token');
async function api(path, method = 'GET', body) {
  const file = body instanceof FormData;
  const res = await fetch('/api' + path, { method, headers: { ...(!file && { 'Content-Type': 'application/json' }), Authorization: `Bearer ${token()}` }, body: file ? body : body && JSON.stringify(body) });
  if (res.status === 401 && token()) { sessionStorage.clear(); location.reload(); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
const values = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
const run = p => p.catch(e => alert(e.message));
function useData(path) {
  const [data, set] = useState([]);
  const load = () => run(api(path).then(set));
  useEffect(() => { load(); }, [path]);
  return [data, load];
}

function Login({ done }) {
  const [isNew, setNew] = useState(false);
  return <>
    <h2>{isNew ? 'Create account' : 'Log in'}</h2>
    <form onSubmit={e => run(api(isNew ? '/register' : '/login', 'POST', values(e)).then(done))}>
      {isNew && <><input name="name" placeholder="Name" required /><select name="role"><option value="artist">Artist</option><option value="owner">Studio owner</option></select></>}
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <button>{isNew ? 'Create account' : 'Log in'}</button>
    </form>
    <button onClick={() => setNew(!isNew)}>{isNew ? 'I have an account' : 'I am new here'}</button>
  </>;
}

const inputs = list => list.map(([n, p]) => <input key={n} name={n} placeholder={p} />);
const details = [['name', 'Name'], ['location', 'Location'], ['services', 'Services'], ['rate', 'Rate per hour (GMD)'], ['genres', 'Genres'], ['equipment', 'Equipment']];
const kind = <select name="type"><option value="studio">Studio</option><option value="producer">Producer</option></select>;

function Owner({ s, load }) {
  const send = (path, method, body) => run(api(`/studios/${s._id}${path}`, method, body).then(() => { alert('Saved'); load(); }));
  return <details><summary>Manage listing</summary>
    <form onSubmit={e => send('', 'PATCH', values(e))}>{details.map(([n, p]) => <input key={n} name={n} placeholder={p} defaultValue={s[n]} />)}<button>Save changes</button></form>
    <form onSubmit={e => { e.preventDefault(); send('/files', 'POST', new FormData(e.target)); }}><input name="file" type="file" accept="image/*,audio/*" required /><button>Upload</button></form>
    <form onSubmit={e => { const v = values(e); send('/slots', 'POST', { ...v, open: e.nativeEvent.submitter.value === 'open' }); }}>
      <input name="date" type="date" required aria-label="Date" /><input name="from" type="number" min="0" max="23" defaultValue="9" aria-label="From hour" /><input name="to" type="number" min="1" max="24" defaultValue="17" aria-label="To hour" />
      <button value="open">Open hours</button><button value="close">Close hours</button></form>
  </details>;
}

function Calendar({ s, canBook }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, load] = useData(`/studios/${s._id}/availability?date=${date}`);
  const [hours, setHours] = useState(1);
  const book = hour => run(api('/bookings', 'POST', { studio: s._id, hours, start: `${date}T${String(hour).padStart(2, '0')}:00Z` }).then(() => { alert('Request sent'); load(); }));
  return <div>
    <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Date" />{' '}
    {canBook && <label>Hours <input type="number" min="1" max="12" value={hours} onChange={e => setHours(+e.target.value)} /></label>}
    <div className="slots">{slots.map(x => <button key={x.hour} disabled={x.taken || !canBook} onClick={() => book(x.hour)}>{x.hour}:00{x.taken && ' booked'}</button>)}</div>
    {!slots.length && <p>No open hours on this date.</p>}
  </div>;
}

function Studios({ user }) {
  const [f, setF] = useState({});
  const [studios, load] = useData('/studios?' + new URLSearchParams(f));
  const [open, setOpen] = useState('');
  return <>
    <h2>Studios and producers</h2>
    <form onChange={e => setF({ ...f, [e.target.name]: e.target.value })} onSubmit={e => e.preventDefault()}>
      {inputs([['q', 'Search'], ['service', 'Service'], ['genre', 'Genre'], ['location', 'Location'], ['min', 'Min price'], ['max', 'Max price']])}
      <select name="type"><option value="">All</option><option value="studio">Studios</option><option value="producer">Producers</option></select>
    </form>
    {user?.role === 'owner' && <form onSubmit={e => { const el = e.target; run(api('/studios', 'POST', values(e)).then(() => { el.reset(); load(); })); }}>
      {kind}{inputs(details)}<button>Add listing</button></form>}
    {studios.map(s => <div className="row" key={s._id}>
      <b>{s.name}</b>, {s.location} ({s.type || 'studio'})
      <div>{s.services}. D{s.rate} per hour. {s.genres}</div>
      {s.equipment && <div>Equipment: {s.equipment}</div>}
      {s.photos?.map(u => <img key={u} src={u} alt={s.name} loading="lazy" />)}
      {s.audio?.map(u => <audio key={u} src={u} controls preload="none" />)}
      {s.reviews.length > 0 && <details><summary>Rated {(s.reviews.reduce((n, r) => n + r.rating, 0) / s.reviews.length).toFixed(1)} of 5 ({s.reviews.length})</summary>{s.reviews.map(r => <p key={r._id}>{r.rating}/5 {r.comment}</p>)}</details>}
      <button onClick={() => setOpen(open === s._id ? '' : s._id)}>See availability</button>
      {open === s._id && <Calendar s={s} canBook={user?.role === 'artist'} />}
      {user?.id === s.owner && <Owner s={s} load={load} />}
    </div>)}
  </>;
}

function Bookings({ user }) {
  const [list, load] = useData('/bookings');
  const set = (id, status) => run(api('/bookings/' + id, 'PATCH', { status }).then(load));
  return <>
    <h2>Bookings</h2>
    {!list.length && <p>No bookings yet.</p>}
    {list.map(b => <div className="row" key={b._id}>
      <b>{b.studio?.name}</b> for {b.artist?.name}<div>{new Date(b.start).toLocaleString('en-GB', { timeZone: 'UTC' })}, {b.hours}h, D{b.amount}, {b.status}</div>
      {user.role === 'owner' && b.status === 'pending' && <button onClick={() => set(b._id, 'confirmed')}>Confirm</button>}{' '}
      {user.role === 'owner' && b.status === 'confirmed' && <button onClick={() => set(b._id, 'completed')}>Mark completed</button>}{' '}
      {['pending', 'confirmed'].includes(b.status) && <button onClick={() => set(b._id, 'cancelled')}>{user.role === 'owner' && b.status === 'pending' ? 'Decline' : 'Cancel'}</button>}
      {user.role === 'artist' && b.status === 'completed' && <form onSubmit={e => run(api(`/bookings/${b._id}/review`, 'POST', values(e)).then(() => alert('Rating saved')))}>
        <input name="rating" type="number" min="1" max="5" required placeholder="1 to 5" /><input name="comment" placeholder="Comment" maxLength="500" /><button>Rate session</button></form>}
    </div>)}
  </>;
}

function Reports() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [rows] = useData(`/reports?from=${range.from}&to=${range.to}`);
  const total = k => rows.reduce((n, r) => n + r[k], 0);
  const max = Math.max(1, ...rows.map(r => r.bookings));
  return <>
    <h2>Reports</h2>
    <form>{['from', 'to'].map(k => <label key={k}>{k} <input type="date" value={range[k]} onChange={e => setRange({ ...range, [k]: e.target.value })} /></label>)}</form>
    <p><b>{total('bookings')}</b> bookings, <b>{total('completed')}</b> completed, <b>{total('cancelled')}</b> cancelled, <b>D{total('revenue')}</b> estimated revenue</p>
    <div className="wide"><table><thead><tr><th>Month</th><th>Booking trend</th><th>Completed</th><th>Cancelled</th><th>Revenue</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r._id}><td>{r._id}</td><td>{r.bookings}<div className="bar" style={{ width: `${r.bookings / max * 100}%` }} /></td><td>{r.completed}</td><td>{r.cancelled}</td><td>D{r.revenue}</td></tr>)}</tbody></table></div>
  </>;
}

function Admin() {
  const [data, load] = useData('/admin');
  const patch = (path, body) => run(api('/admin/' + path, 'PATCH', body).then(load));
  return <>
    <h2>Users</h2>
    {data.users?.map(u => <div className="row" key={u._id}>{u.name}, {u.email}, {u.role} {u.role !== 'admin' && <button onClick={() => patch('users/' + u._id, { active: !u.active })}>{u.active ? 'Suspend' : 'Restore'}</button>}</div>)}
    <h2>Listings</h2>
    {data.studios?.map(s => <div className="row" key={s._id}>{s.name}, {s.location} <button onClick={() => patch('studios/' + s._id, { hidden: !s.hidden })}>{s.hidden ? 'Show' : 'Hide'}</button></div>)}
    <h2>Reviews</h2>
    {data.reviews?.map(r => <div className="row" key={r._id}>{r.studio?.name}: {r.rating}/5 {r.comment} <button onClick={() => patch('reviews/' + r._id, { hidden: !r.hidden })}>{r.hidden ? 'Show' : 'Hide'}</button></div>)}
    <Reports />
  </>;
}

function App() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('user')));
  const [page, setPage] = useState('Studios');
  const pages = ['Studios', ...(!user ? ['Log in'] : user.role === 'admin' ? ['Admin dashboard', 'Bookings'] : user.role === 'owner' ? ['Bookings', 'Reports'] : ['Bookings'])];
  const done = ({ token, user }) => { sessionStorage.setItem('token', token); sessionStorage.setItem('user', JSON.stringify(user)); setUser(user); setPage('Studios'); };
  return <>
    <header><h1>StudioLink Gambia</h1>
      {pages.map(p => <button key={p} onClick={() => setPage(p)}>{p}</button>)}
      {user && <button onClick={() => { sessionStorage.clear(); setUser(null); setPage('Studios'); }}>Log out</button>}
    </header>
    <main>
      {page === 'Studios' && <Studios user={user} />}
      {page === 'Log in' && <Login done={done} />}
      {page === 'Bookings' && <Bookings user={user} />}
      {page === 'Reports' && <Reports />}
      {page === 'Admin dashboard' && <Admin />}
    </main>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
