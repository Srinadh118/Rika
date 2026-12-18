import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from './auth/AuthContext';

type AuthMode = 'login' | 'register';

function LoginScreen({
  onSuccess,
  fading = false,
}: {
  onSuccess?: () => void;
  fading?: boolean;
}) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await (mode === 'login' ? login(email.trim(), password) : register(email.trim(), password));
      onSuccess?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`login-screen${fading ? ' login-screen--fading' : ''}`}>
      <section className="login-panel" aria-labelledby="login-title">
        <p className="mono-label login-kicker">RIKA / DAILY RECORD</p>
        <h1 id="login-title">{mode === 'login' ? 'WELCOME BACK.' : 'START HERE.'}</h1>
        <p className="login-description">A place to keep the days as they happen.</p>
        <form className="login-form" onSubmit={submit}>
          <label className="mono-label" htmlFor="login-email">EMAIL</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <label className="mono-label" htmlFor="login-password">PASSWORD</label>
          <input
            id="login-password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'register' ? 10 : undefined}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="login-submit" type="submit" disabled={busy}>
            {busy ? 'PLEASE WAIT' : mode === 'login' ? 'LOG IN' : 'CREATE ACCOUNT'}
          </button>
        </form>
        <button
          className="login-switch"
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
          }}
        >
          {mode === 'login' ? 'NEED AN ACCOUNT? CREATE ONE' : 'ALREADY HAVE AN ACCOUNT? LOG IN'}
        </button>
      </section>
    </main>
  );
}

function HomeScreen() {
  const { logout } = useAuth();
  return (
    <main className="home-screen">
      <header className="home-header">
        <span className="home-wordmark">R.</span>
        <button className="home-logout" onClick={() => void logout()}>LOG OUT</button>
      </header>
      <section className="home-content">
        <p className="mono-label home-caption">RIKA / DAILY RECORD</p>
        <h1>HOME.</h1>
      </section>
    </main>
  );
}

function SplashScreen() {
  return (
    <main className="launch-splash" aria-label="Rika">
      <div className="launch-logo" aria-hidden="true">
        <span className="launch-letter">R<span className="launch-period">.</span></span>
      </div>
    </main>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [loginTransition, setLoginTransition] = useState(false);
  const [loginFading, setLoginFading] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 3_250);
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function finishLoginTransition() {
    setLoginTransition(true);
    window.requestAnimationFrame(() => setLoginFading(true));
    timer.current = window.setTimeout(() => {
      setLoginTransition(false);
      setLoginFading(false);
    }, 1_100);
  }

  if (showSplash || loading) return <SplashScreen />;

  if (user) {
    return (
      <>
        <HomeScreen />
        {loginTransition && <LoginScreen fading={loginFading} onSuccess={finishLoginTransition} />}
      </>
    );
  }

  return <LoginScreen onSuccess={finishLoginTransition} />;
}
