import React, { useState } from 'react';
import { studioService } from '../api/services';
import { useApp, useLoad, useAct, values, Spinner, Field, Card } from '../components/ui';

function ListingForm({ s = {}, onSave, busy, label }) {
  return <form className="row" onSubmit={e => { const form = e.target; onSave(values(e)).then(ok => ok && !s._id && form.reset()); }}>
    <Field label="Name" name="name" defaultValue={s.name} required />
    <Field label="Location" name="location" defaultValue={s.location} required />
    <Field label="Services" name="services" defaultValue={s.services} required />
    <Field label="Rate per hour (GMD)" name="rate" type="number" min="0" defaultValue={s.rate} required />
    <Field label="Type" name="type" as="select" defaultValue={s.type || 'studio'}><option value="studio">Studio</option><option value="producer">Producer</option></Field>
    <Field label="Genres" name="genres" defaultValue={s.genres} />
    <Field col="col-12" label="Equipment" name="equipment" defaultValue={s.equipment} />
    <div><button className="btn btn-primary" disabled={busy}>{label}</button></div>
  </form>;
}
export default function Manage() {
  const { user } = useApp();
  const { data, loading, reload } = useLoad(() => studioService.list({}));
  const [act, busy] = useAct();
  const [open, setOpen] = useState('');
  const run = (fn, msg) => act(async () => { await fn(); await reload(); }, msg);
  if (loading) return <Spinner />;
  return <>
    <h2>My listings</h2>
    {data?.filter(s => s.owner === user.id).map(s => <Card key={s._id}>
      <h5>{s.name}</h5>
      <button className="btn btn-outline-primary me-2" onClick={() => setOpen(open === s._id ? '' : s._id)}>Edit</button>
      <button className="btn btn-outline-danger" disabled={busy} onClick={() => confirm(`Delete ${s.name}?`) && run(() => studioService.remove(s._id), 'Listing deleted')}>Delete</button>
      {open === s._id && <>
        <ListingForm s={s} busy={busy} label="Save changes" onSave={v => run(() => studioService.update(s._id, v), 'Listing saved')} />
        <form className="d-flex gap-2 my-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); run(() => studioService.addFile(s._id, f), 'File uploaded'); }}>
          <input className="form-control" type="file" name="file" accept="image/*,audio/*" required aria-label="Photo or audio" /><button className="btn btn-secondary" disabled={busy}>Upload</button></form>
        <form className="row" onSubmit={e => { const v = values(e); const openIt = e.nativeEvent.submitter.value === 'open'; run(() => studioService.setSlots(s._id, { ...v, open: openIt }), openIt ? 'Hours opened' : 'Hours closed'); }}>
          <Field col="col-sm-4" label="Date" name="date" type="date" required />
          <Field col="col-sm-4" label="From hour" name="from" type="number" min="0" max="23" defaultValue="9" required />
          <Field col="col-sm-4" label="To hour" name="to" type="number" min="1" max="24" defaultValue="17" required />
          <div><button className="btn btn-secondary me-2" value="open">Open hours</button><button className="btn btn-outline-secondary" value="close">Close hours</button></div></form>
      </>}
    </Card>)}
    <h4>Add a listing</h4>
    <ListingForm busy={busy} label="Add listing" onSave={v => run(() => studioService.create(v), 'Listing added')} />
  </>;
}
