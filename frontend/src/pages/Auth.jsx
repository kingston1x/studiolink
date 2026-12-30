import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../api/services';
import { useApp, useAct, values, Field } from '../components/ui';

export default function Auth({ isNew }) {
  const { signIn, flash } = useApp();
  const [act, busy] = useAct();
  const go = useNavigate();
  const submit = e => {
    const { confirm, ...v } = values(e);
    if (isNew && v.password !== confirm) return flash('The passwords do not match', 'danger');
    act(async () => { signIn(await authService[isNew ? 'register' : 'login'](v)); go('/'); }, 'Welcome');
  };
  return <form className="row mx-auto" style={{ maxWidth: 420 }} onSubmit={submit} key={String(isNew)}>
    <h2>{isNew ? 'Create account' : 'Log in'}</h2>
    {isNew && <><Field col="col-12" label="Name" name="name" required minLength="2" />
      <Field col="col-12" label="I am a" name="role" as="select"><option value="artist">Artist</option><option value="owner">Studio owner or producer</option></Field></>}
    <Field col="col-12" label="Email" name="email" type="email" required />
    <Field col="col-12" label="Password" name="password" type="password" required minLength={isNew ? 8 : 1} />
    {isNew && <Field col="col-12" label="Confirm password" name="confirm" type="password" required />}
    <div className="col-12"><button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Please wait' : isNew ? 'Create account' : 'Log in'}</button>
      <Link to={isNew ? '/login' : '/register'}>{isNew ? 'I have an account' : 'Create an account'}</Link></div>
  </form>;
}
