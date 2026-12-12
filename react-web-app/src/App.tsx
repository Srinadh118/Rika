import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { useAuth } from './auth/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try { await (mode === 'login' ? login(email, password) : register(email, password)); navigate('/app', { replace: true }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not authenticate'); }
    finally { setBusy(false); }
  }
  return <main className="auth-layout"><section className="auth-card"><div className="brand-mark">d</div><p className="eyebrow">A little better, every day</p><h1>{mode === 'login' ? 'Welcome back.' : 'Start your journey.'}</h1><p className="muted">Build consistency one day at a time.</p>
    <form onSubmit={submit}><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>{error && <p className="error" role="alert">{error}</p>}<button disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button></form>
    <p className="switch">{mode === 'login' ? 'New here?' : 'Already have an account?'} <button className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p>
  </section></main>;
}

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  async function signOut() { await logout(); navigate('/login', { replace: true }); }
  return <main className="shell"><header className="topbar"><div className="brand"><span className="brand-mark small">d</span> Daily Tracker</div><button className="secondary" onClick={signOut}>Log out</button></header><section className="welcome"><p className="eyebrow">YOUR SPACE</p><h1>Good to have you here.</h1><p className="muted">Signed in as {user?.email}. Your daily rhythm starts here.</p><div className="empty-state"><div className="empty-icon">✳</div><h2>Your next chapter starts today.</h2><p>Activity tracking will take shape here. We’ll build it around your routine.</p></div></section></main>;
}

export default function App() {
  const { user } = useAuth();
  return <Routes><Route path="/login" element={user ? <Navigate to="/app" replace /> : <LoginPage />} /><Route element={<ProtectedRoute />}><Route path="/app" element={<Dashboard />} /></Route><Route path="*" element={<Navigate to={user ? '/app' : '/login'} replace />} /></Routes>;
}
