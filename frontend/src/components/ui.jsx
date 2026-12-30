import React, { createContext, useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export const App = createContext();
export const useApp = () => useContext(App);
export const values = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
export const when = d => new Date(d).toLocaleString('en-GB', { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' }) + ' GMT';

// Loads data and tracks the loading state.
export function useLoad(fn, deps = []) {
  const { flash } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const reload = () => fn().then(setData).catch(e => flash(e.message, 'danger')).finally(() => setLoading(false));
  useEffect(() => { setLoading(true); reload(); }, deps);
  return { data, loading, reload };
}
// Runs an action, shows the result and disables buttons while it runs.
export function useAct() {
  const { flash } = useApp();
  const [busy, setBusy] = useState(false);
  const act = async (fn, message) => {
    setBusy(true);
    try { await fn(); flash(message, 'success'); return true; }
    catch (e) { flash(e.message, 'danger'); return false; }
    finally { setBusy(false); }
  };
  return [act, busy];
}
export const Spinner = () => <div className="text-center my-4"><div className="spinner-border" role="status"><span className="visually-hidden">Loading</span></div></div>;
export function Guard({ roles, children }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return roles && !roles.includes(user.role) ? <Navigate to="/" replace /> : children;
}
export const Field = ({ label, as: Tag = 'input', col = 'col-sm-6', children, ...props }) =>
  <div className={col}><label className="form-label w-100">{label}<Tag className={Tag === 'select' ? 'form-select' : 'form-control'} {...props}>{children}</Tag></label></div>;
export const Card = ({ children }) => <div className="card mb-3"><div className="card-body">{children}</div></div>;
