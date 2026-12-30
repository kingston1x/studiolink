import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { studioService, reviewService, bookingService } from '../api/services';
import { useApp, useLoad, useAct, Spinner, Card } from '../components/ui';

const PER_PAGE = 6;
export function StudioList() {
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const { data, loading } = useLoad(() => studioService.list(filters), [filters]);
  const pages = Math.max(1, Math.ceil((data?.length || 0) / PER_PAGE));
  return <>
    <h2>Studios and producers</h2>
    <div className="row g-2 mb-3">{[['q', 'Search'], ['service', 'Service'], ['genre', 'Genre'], ['location', 'Location'], ['min', 'Min price'], ['max', 'Max price']].map(([n, p]) =>
      <div className="col-6 col-md-2" key={n}><input className="form-control" placeholder={p} aria-label={p} type={['min', 'max'].includes(n) ? 'number' : 'text'} onChange={e => { setFilters({ ...filters, [n]: e.target.value }); setPage(1); }} /></div>)}</div>
    {loading && <Spinner />}
    {data && !data.length && <p>No listings match your search.</p>}
    <div className="row">{data?.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(s => <div className="col-md-6" key={s._id}><Card>
      <h5>{s.name}</h5><p>{s.location}. {s.services}. D{s.rate} per hour.</p><Link className="btn btn-primary" to={`/studios/${s._id}`}>View details</Link>
    </Card></div>)}</div>
    {pages > 1 && <div className="d-flex gap-2 align-items-center"><button className="btn btn-outline-primary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page} of {pages}<button className="btn btn-outline-primary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>}
  </>;
}
export function StudioDetail() {
  const { id } = useParams();
  const { user } = useApp();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState(1);
  const [act, busy] = useAct();
  const studio = useLoad(() => studioService.get(id), [id]);
  const reviews = useLoad(() => reviewService.list(id), [id]);
  const slots = useLoad(() => studioService.availability(id, date), [id, date]);
  const s = studio.data;
  if (studio.loading) return <Spinner />;
  if (!s) return <p>Listing not found. <Link to="/">Back to studios</Link></p>;
  const book = hour => act(async () => { await bookingService.create({ studio: id, hours, start: `${date}T${String(hour).padStart(2, '0')}:00Z` }); await slots.reload(); }, 'Booking request sent');
  return <>
    <h2>{s.name}</h2><p>{s.location} ({s.type}). {s.services}. D{s.rate} per hour.<br />{s.genres}<br />{s.equipment}</p>
    {s.photos?.map(u => <img key={u} src={u} alt={s.name} className="img-thumbnail me-2" style={{ maxWidth: 200 }} />)}
    {s.audio?.map(u => <audio key={u} src={u} controls className="d-block mw-100" />)}
    <Card><h5>Availability</h5>
      <div className="d-flex gap-2 flex-wrap"><input type="date" aria-label="Date" className="form-control w-auto" value={date} onChange={e => setDate(e.target.value)} />
        {user?.role === 'artist' && <input type="number" aria-label="Hours" min="1" max="12" className="form-control w-auto" value={hours} onChange={e => setHours(+e.target.value)} />}</div>
      {slots.loading ? <Spinner /> : <div className="d-flex gap-2 flex-wrap mt-2">{slots.data?.map(x => <button key={x.hour} className="btn btn-outline-primary" disabled={busy || x.taken || user?.role !== 'artist'} onClick={() => book(x.hour)}>{x.hour}:00{x.taken && ' booked'}</button>)}{!slots.data?.length && 'No open hours on this date.'}</div>}
      {!user && <Link to="/login">Log in as an artist to book</Link>}
    </Card>
    <h5>Reviews</h5>{reviews.loading && <Spinner />}{reviews.data?.map(r => <Card key={r._id}>{r.rating}/5 {r.comment}</Card>)}{reviews.data && !reviews.data.length && <p>No reviews yet.</p>}
  </>;
}
