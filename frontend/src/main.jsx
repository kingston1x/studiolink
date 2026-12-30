import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { App, Guard } from './components/ui';
import Auth from './pages/Auth';
import Manage from './pages/Manage';
import { StudioList, StudioDetail } from './pages/Studios';
import { BookingList, BookingDetail, MyReviews } from './pages/Bookings';
import { Reports, Admin } from './pages/Dashboards';

const links = { artist: [['/bookings', 'Bookings'], ['/reviews', 'My reviews']], owner: [['/manage', 'My listings'], ['/bookings', 'Bookings'], ['/reports', 'Reports']], admin: [['/admin', 'Admin dashboard'], ['/bookings', 'Bookings']] };

function Root() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('user')));
  const [alert, setAlert] = useState(null);
  const { pathname } = useLocation();
  React.useEffect(() => { if (alert) { const t = setTimeout(() => setAlert(null), 4000); return () => clearTimeout(t); } }, [alert]);
  const flash = (text, type) => text && setAlert({ text, type });
  const signIn = ({ token, user }) => { sessionStorage.setItem('token', token); sessionStorage.setItem('user', JSON.stringify(user)); setUser(user); };
  const signOut = () => { sessionStorage.clear(); setUser(null); };
  const guard = (el, ...roles) => <Guard roles={roles.length ? roles : null}>{el}</Guard>;
  return <App.Provider value={{ user, signIn, flash }}>
    <nav className="navbar bg-dark" data-bs-theme="dark"><div className="container justify-content-start gap-3 flex-wrap">
      <Link className="navbar-brand me-auto" to="/">StudioLink Gambia</Link>
      {[['/', 'Studios'], ...(links[user?.role] || [])].map(([to, text]) => <NavLink className="nav-link text-light" key={to} to={to} end={to === '/'}>{text}</NavLink>)}
      {user ? <Link className="btn btn-outline-light" to="/" onClick={signOut}>Log out</Link> : <Link className="btn btn-warning" to="/login">Log in</Link>}
    </div></nav>
    <main className="container py-4">
      {alert && <div role="alert" className={`alert alert-${alert.type} position-fixed bottom-0 end-0 m-3 z-3`}>{alert.text}</div>}
      <Routes key={pathname}>
        <Route path="/" element={<StudioList />} />
        <Route path="/studios/:id" element={<StudioDetail />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth isNew />} />
        <Route path="/bookings" element={guard(<BookingList />)} />
        <Route path="/bookings/:id" element={guard(<BookingDetail />)} />
        <Route path="/reviews" element={guard(<MyReviews />, 'artist')} />
        <Route path="/manage" element={guard(<Manage />, 'owner')} />
        <Route path="/reports" element={guard(<Reports />, 'owner', 'admin')} />
        <Route path="/admin" element={guard(<Admin />, 'admin')} />
        <Route path="*" element={<p>Page not found. <Link to="/">Back to studios</Link></p>} />
      </Routes>
    </main>
  </App.Provider>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><Root /></BrowserRouter>);
