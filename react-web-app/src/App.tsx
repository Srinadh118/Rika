import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from './auth/AuthContext';
import { appApi, type Profile } from './auth/api';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SetupWizard } from './features/setup/SetupWizard';
import { DayPage } from './features/day/DayPage';
import { WeekPage } from './features/week/WeekPage';
import { TrackersPage } from './features/trackers/TrackersPage';

function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { await (mode === 'login' ? login(email, password) : register(email, password)); navigate('/app', { replace: true }); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not authenticate'); } finally { setBusy(false); } }
  return <main className="auth-layout"><section className="auth-card"><div className="brand-mark">r</div><p className="eyebrow">A DAILY COMPANION</p><h1>{mode === 'login' ? 'Welcome back.' : 'Begin quietly.'}</h1><p className="body-copy">A place to keep what you actually logged. Nothing more is asked of you.</p><form onSubmit={submit} className="auth-form"><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>{error && <p className="error" role="alert">{error}</p>}<button className="primary-button" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}</button></form><p className="switch">{mode === 'login' ? 'New here?' : 'Already have an account?'} <button className="text-submit" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p></section></main>;
}

function DailyApp() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const loadProfile = () => { setLoading(true); appApi.profile().then((value) => { setProfile(value); setLoadError(''); }).catch((cause) => setLoadError(cause instanceof Error ? cause.message : 'Could not load your profile')).finally(() => setLoading(false)); };
  useEffect(() => { loadProfile(); }, []);
  if (loading) return <main className="loading-state">Opening your day…</main>;
  if (loadError) return <main className="loading-state"><p>{loadError}</p><button className="quiet-link" onClick={loadProfile}>Try again</button></main>;
  if (!profile?.onboardingComplete) return <SetupWizard onComplete={loadProfile} />;
  async function signOut() { await logout(); navigate('/login', { replace: true }); }
  return <><Routes><Route index element={<DayPage />} /><Route path="day/:date" element={<DayPage />} /><Route path="week" element={<WeekPage />} /><Route path="trackers" element={<TrackersPage />} /><Route path="*" element={<Navigate to="/app" replace />} /></Routes><button className="session-exit" title={`Log out ${user?.email || ''}`} onClick={() => void signOut()}>Log out</button></>;
}

export default function App() {
  const { user } = useAuth();
  return <Routes><Route path="/login" element={user ? <Navigate to="/app" replace /> : <LoginPage />} /><Route element={<ProtectedRoute />}><Route path="/app/*" element={<DailyApp />} /></Route><Route path="*" element={<Navigate to={user ? '/app' : '/login'} replace />} /></Routes>;
}
