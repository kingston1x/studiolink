import React, { useState } from 'react';
import { adminService, reviewService } from '../api/services';
import { useLoad, useAct, Spinner, Field, Card } from '../components/ui';

export function Reports() {
  const [range, setRange] = useState({ from: '', to: '' });
  const { data: rows, loading } = useLoad(() => adminService.reports(range), [range]);
  const total = k => (rows || []).reduce((n, r) => n + r[k], 0);
  const max = Math.max(1, ...(rows || []).map(r => r.bookings));
  return <><h2>Reports</h2>
    <div className="row">{['from', 'to'].map(k => <Field key={k} label={k === 'from' ? 'From' : 'To'} type="date" value={range[k]} onChange={e => setRange({ ...range, [k]: e.target.value })} />)}</div>
    <div className="row">{[['Bookings', total('bookings')], ['Completed', total('completed')], ['Cancelled', total('cancelled')], ['Estimated revenue', 'D' + total('revenue')]].map(([k, v]) => <div className="col-6 col-md-3" key={k}><Card><div>{k}</div><b className="fs-4">{v}</b></Card></div>)}</div>
    {loading ? <Spinner /> : <div className="table-responsive"><table className="table"><thead><tr><th>Month</th><th>Booking trend</th><th>Completed</th><th>Cancelled</th><th>Revenue</th></tr></thead>
      <tbody>{rows?.map(r => <tr key={r._id}><td>{r._id}</td><td>{r.bookings}<div className="progress"><div className="progress-bar" style={{ width: `${r.bookings / max * 100}%` }} /></div></td><td>{r.completed}</td><td>{r.cancelled}</td><td>D{r.revenue}</td></tr>)}</tbody></table></div>}
  </>;
}
export function Admin() {
  const { data, loading, reload } = useLoad(adminService.overview);
  const [act, busy] = useAct();
  const run = fn => act(async () => { await fn(); await reload(); }, 'Updated');
  if (loading) return <Spinner />;
  const section = (title, items, text, label, onClick, extra) => <><h4>{title}</h4>{items?.map(x => <div className="d-flex gap-2 flex-wrap border-bottom py-2" key={x._id}><span className="me-auto">{text(x)}</span>{label(x) && <button className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => run(() => onClick(x))}>{label(x)}</button>}{extra?.(x)}</div>)}</>;
  return <><h2>Admin dashboard</h2>
    {section('Users', data?.users, u => `${u.name}, ${u.email}, ${u.role}`, u => u.role !== 'admin' && (u.active ? 'Suspend' : 'Restore'), u => adminService.setUser(u._id, !u.active))}
    {section('Listings', data?.studios, s => `${s.name}, ${s.location}`, s => s.hidden ? 'Show' : 'Hide', s => adminService.setStudio(s._id, !s.hidden))}
    {section('Reviews', data?.reviews, r => `${r.studio?.name}: ${r.rating}/5 ${r.comment || ''}`, r => r.hidden ? 'Show' : 'Hide', r => adminService.setReview(r._id, !r.hidden),
      r => <button className="btn btn-sm btn-outline-danger" onClick={() => confirm('Delete this review?') && run(() => reviewService.remove(r._id))}>Delete</button>)}
    <div className="mt-4"><Reports /></div></>;
}
