import React from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { bookingService, reviewService } from '../api/services';
import { useApp, useLoad, useAct, values, when, Spinner, Field, Card } from '../components/ui';

export function BookingList() {
  const { data, loading } = useLoad(bookingService.list);
  if (loading) return <Spinner />;
  return <><h2>Bookings</h2>{!data?.length && <p>No bookings yet.</p>}
    {data?.map(b => <Card key={b._id}><b>{b.studio?.name}</b> for {b.artist?.name}<div>{when(b.start)}, {b.hours}h, D{b.amount} <span className="badge text-bg-secondary">{b.status}</span></div><Link to={`/bookings/${b._id}`}>View details</Link></Card>)}</>;
}
export function BookingDetail() {
  const { id } = useParams();
  const { user } = useApp();
  const go = useNavigate();
  const { data: b, loading, reload } = useLoad(() => bookingService.get(id), [id]);
  const [act, busy] = useAct();
  const run = (fn, msg) => act(async () => { await fn(); await reload(); }, msg);
  if (loading) return <Spinner />;
  if (!b) return <p>Booking not found.</p>;
  const button = (status, text, style = 'primary') => <button className={`btn btn-${style} me-2`} disabled={busy} onClick={() => run(() => bookingService.update(id, { status }), `Booking ${status}`)}>{text}</button>;
  return <><h2>{b.studio?.name}</h2>
    <p>{b.studio?.location}<br />Artist: {b.artist?.name}<br />{when(b.start)}, {b.hours}h, D{b.amount}<br />Status: {b.status}</p>
    {user.role === 'owner' && b.status === 'pending' && button('confirmed', 'Confirm')}
    {user.role === 'owner' && b.status === 'confirmed' && button('completed', 'Mark completed', 'success')}
    {['pending', 'confirmed'].includes(b.status) && button('cancelled', 'Cancel booking', 'outline-danger')}
    {b.status === 'cancelled' && <button className="btn btn-danger" disabled={busy} onClick={() => confirm('Delete this booking?') && act(async () => { await bookingService.remove(id); go('/bookings'); }, 'Booking deleted')}>Delete</button>}
    {user.role === 'artist' && b.status === 'pending' && <form className="row mt-3" onSubmit={e => { const v = values(e); run(() => bookingService.update(id, { start: v.start + 'Z', hours: v.hours }), 'Booking rescheduled'); }}>
      <Field label="New start (GMT)" name="start" type="datetime-local" step="3600" required /><Field label="Hours" name="hours" type="number" min="1" max="12" defaultValue={b.hours} required />
      <div><button className="btn btn-secondary" disabled={busy}>Reschedule</button></div></form>}
    {user.role === 'artist' && b.status === 'completed' && <form className="row mt-3" onSubmit={e => { const v = values(e); act(() => bookingService.review(id, v), 'Review saved'); }}>
      <Field label="Rating (1 to 5)" name="rating" type="number" min="1" max="5" required /><Field label="Comment" name="comment" maxLength="500" />
      <div><button className="btn btn-secondary" disabled={busy}>Rate session</button></div></form>}
  </>;
}
export function MyReviews() {
  const { data, loading, reload } = useLoad(reviewService.mine);
  const [act, busy] = useAct();
  const [editing, setEditing] = React.useState(null);
  const run = (fn, msg) => act(async () => { await fn(); await reload(); }, msg);
  if (loading) return <Spinner />;
  return <><h2>My reviews</h2>{!data?.length && <p>Rate a completed booking to see it here.</p>}
    {data?.map(r => <Card key={r._id}><b>{r.studio?.name}</b>: {r.rating}/5 {r.comment}<div>
      <button className="btn btn-outline-primary me-2" onClick={() => act(async () => setEditing(await reviewService.get(r._id)), '')}>Edit</button>
      <button className="btn btn-outline-danger" disabled={busy} onClick={() => confirm('Delete this review?') && run(() => reviewService.remove(r._id), 'Review deleted')}>Delete</button></div>
      {editing?._id === r._id && <form className="row" onSubmit={e => { const v = values(e); run(() => reviewService.update(r._id, v), 'Review updated').then(ok => ok && setEditing(null)); }}>
        <Field label="Rating" name="rating" type="number" min="1" max="5" defaultValue={editing.rating} required /><Field label="Comment" name="comment" defaultValue={editing.comment} maxLength="500" />
        <div><button className="btn btn-primary">Save changes</button></div></form>}
    </Card>)}</>;
}
