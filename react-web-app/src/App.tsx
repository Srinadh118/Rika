import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from './auth/AuthContext';
import { appApi, type Day, type DaySlot, type TrackerField } from './auth/api';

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
        <p className="mono-label login-kicker">RIKA.</p>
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

type HomeTab = 'today' | 'stats' | 'log';
const homeTabs: { id: HomeTab; label: string; heading: string }[] = [
  { id: 'today', label: 'Today', heading: 'DAY.' },
  { id: 'stats', label: 'Stats', heading: 'STATS.' },
  { id: 'log', label: 'Log', heading: 'LOG.' },
];

function HomeScreen() {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<HomeTab>('today');
  const [isProfile, setIsProfile] = useState(false);
  const [darkMode, setDarkMode] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [day, setDay] = useState<Day | null>(null);
  const [dayLoading, setDayLoading] = useState(true);
  const [dayError, setDayError] = useState('');
  const [selectedTracker, setSelectedTracker] = useState<string | null>(null);
  const [draftValues, setDraftValues] = useState<Record<string, unknown>>({});
  const [savingTracker, setSavingTracker] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    appApi.day().then((today) => {
      if (active) setDay(today);
    }).catch((cause) => {
      if (active) setDayError(cause instanceof Error ? cause.message : 'Could not load today.');
    }).finally(() => {
      if (active) setDayLoading(false);
    });
    const clock = window.setInterval(() => setNow(new Date()), 30_000);
    return () => {
      active = false;
      window.clearInterval(clock);
    };
  }, []);

  const slots = day?.slots ?? [];
  const completed = slots.filter((slot) => slot.state === 'resolved' && slot.resolution !== 'skipped').length;
  const taskSlots = slots.filter((slot) => slot.category === 'task');
  const valueSlots = slots.filter((slot) => slot.category !== 'task');
  const total = slots.length;
  const percentage = total ? Math.round((completed / total) * 100) : 0;
  const inProgress = slots.filter((slot) => slot.state === 'acknowledged');

  const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' }).format(now).toUpperCase();
  const timeLabel = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);

  function valuesFor(slot: DaySlot): Record<string, unknown> {
    const last = slot.entries[slot.entries.length - 1]?.value;
    if (last && typeof last === 'object' && !Array.isArray(last)) return last as Record<string, unknown>;
    const field = slot.fields?.[0];
    return field && last !== undefined ? { [field.key]: last } : {};
  }

  function fieldInput(field: TrackerField, slot: DaySlot) {
    const value = draftValues[field.key] ?? valuesFor(slot)[field.key] ?? '';
    if (field.type === 'toggle') return <input type="checkbox" checked={value === true} onChange={(event) => setDraftValues((current) => ({ ...current, [field.key]: event.target.checked }))} />;
    return <input aria-label={field.label} type={field.type === 'time' ? 'time' : field.type === 'numeric' ? 'number' : 'text'} value={String(value)} onChange={(event) => setDraftValues((current) => ({ ...current, [field.key]: field.type === 'numeric' && event.target.value ? Number(event.target.value) : event.target.value }))} />;
  }

  async function toggleTaskField(slot: DaySlot, key: string, checked: boolean) {
    if (!day) return;
    const values = { ...valuesFor(slot), [key]: checked };
    setSavingTracker(true);
    try { setDay(await appApi.log(day.date, slot.trackerId, values)); }
    catch (cause) { setDayError(cause instanceof Error ? cause.message : 'Could not update this task.'); }
    finally { setSavingTracker(false); }
  }

  async function saveTracker(slot: DaySlot) {
    if (!day) return;
    const fields = slot.fields?.length ? slot.fields : [{ key: 'value', label: slot.name, type: slot.type || 'note', required: true }];
    const values = Object.fromEntries(fields.map((field) => [field.key, draftValues[field.key] ?? valuesFor(slot)[field.key]]));
    setSavingTracker(true);
    try {
      setDay(await appApi.log(day.date, slot.trackerId, fields.length === 1 && fields[0].key === 'value' ? values.value : values));
      setSelectedTracker(null);
      setDraftValues({});
    } catch (cause) {
      setDayError(cause instanceof Error ? cause.message : 'Could not save this tracker.');
    } finally { setSavingTracker(false); }
  }

  function selectTab(tab: HomeTab) {
    setActiveTab(tab);
    setIsProfile(false);
  }

  function finishSwipe(x: number, y: number) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = x - start.x;
    const dy = y - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    const index = homeTabs.findIndex((tab) => tab.id === activeTab);
    const nextIndex = Math.max(0, Math.min(homeTabs.length - 1, index + (dx < 0 ? 1 : -1)));
    selectTab(homeTabs[nextIndex].id);
  }

  return (
    <main className="home-screen" data-theme={darkMode ? 'dark' : 'light'}>
      <header className="home-header">
        <nav className="home-nav" aria-label="Main navigation">
          <button className="home-wordmark" aria-label="Go to home" onClick={() => selectTab('today')}>
            R<span className="home-wordmark-period">.</span>
          </button>
          <span className="home-nav-title">Day.</span>
          <button
            className={`home-profile-button${isProfile ? ' home-profile-button--active' : ''}`}
            aria-label={isProfile ? 'Return to day' : 'Open profile'}
            aria-current={isProfile ? 'page' : undefined}
            onClick={() => setIsProfile((current) => !current)}
          >
            P
          </button>
        </nav>
      </header>
      <section
        className="home-content"
        onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
        onTouchEnd={(event) => { const point = event.changedTouches[0]; finishSwipe(point.clientX, point.clientY); }}
      >
        {isProfile ? (
          <div className="profile-sections">
            <section className="profile-section" aria-labelledby="account-heading">
              <p className="mono-label home-caption">ACCOUNT</p>
              <h1 id="account-heading">PROFILE.</h1>
              <button className="home-logout" onClick={() => void logout()}>LOG OUT</button>
            </section>
            <section className="profile-section settings-section" aria-labelledby="settings-heading">
              <p className="mono-label home-caption">SETTINGS</p>
              <div className="settings-row">
                <div>
                  <h2 id="settings-heading">Dark mode</h2>
                  <p>Use a dark background throughout the app.</p>
                </div>
                <button
                  className="theme-switch"
                  type="button"
                  role="switch"
                  aria-checked={darkMode}
                  aria-label="Dark mode"
                  onClick={() => setDarkMode((current) => !current)}
                >
                  <span />
                </button>
              </div>
            </section>
          </div>
        ) : activeTab === 'today' ? (
          <div className="today-page">
            <div className="today-date">
              <time className="mono-label" dateTime={now.toISOString()}>{dateLabel} · {timeLabel}</time>
            </div>
            <div className="today-summary">
              <div className="today-progress">

                <div className="today-percentage">{dayLoading ? '—' : percentage}<span>%</span></div>
              </div>
              <div className="today-status">
                <p>{inProgress.length ? 'IN PROGRESS.' : total && completed === total ? 'COMPLETE.' : 'READY.'}</p>
                <span>{completed} OF {total}</span>
              </div>
            </div>
            <section className="today-routines" aria-label="Today trackers">
              {dayLoading ? <p className="today-empty">Loading today…</p> : dayError ? <p className="today-error" role="alert">{dayError}</p> : valueSlots.length ? (
                <div className="tracker-grid">
                  {valueSlots.map((slot) => {
                    const expanded = selectedTracker === slot.trackerId;
                    const saved = slot.entries.length > 0;
                    const values = valuesFor(slot);
                    const fields = slot.fields?.length ? slot.fields : [{ key: 'value', label: slot.name, type: slot.type || 'note', required: true }];
                    return <article key={slot.trackerId} className={`tracker-tile${expanded ? ' tracker-tile--expanded' : ''}${saved ? ' tracker-tile--saved' : ''}`}>
                      <button type="button" className="tracker-tile-toggle" aria-expanded={expanded} onClick={() => { setSelectedTracker(expanded ? null : slot.trackerId); setDraftValues({}); }}>
                        <span className={saved ? 'tracker-tile-name tracker-tile-name--saved' : 'tracker-tile-name'}>{slot.name}</span>
                        {saved && <span className="tracker-tile-values">{fields.map((field) => values[field.key] === undefined ? null : <span key={field.key}>{field.type === 'toggle' ? (values[field.key] ? 'YES' : 'NO') : String(values[field.key])}</span>)}</span>}
                      </button>
                      {expanded && <div className="tracker-tile-fields">{fields.map((field) => <label key={field.key} className={`tracker-field${field.type === 'time' ? ' tracker-field--time' : ''}`}>{field.type !== 'time' && <span>{field.label}{field.required ? ' *' : ''}</span>}{fieldInput(field, slot)}</label>)}<button type="button" disabled={savingTracker} onClick={() => void saveTracker(slot)}>{savingTracker ? 'SAVING…' : 'SAVE ENTRY'}</button></div>}
                    </article>;
                  })}
                </div>
              ) : taskSlots.length === 0 ? <p className="today-empty">No trackers scheduled today.</p> : null}
            </section>
            {!dayLoading && !dayError && taskSlots.map((slot) => {
              const fields = slot.fields?.length ? slot.fields : [];
              const values = valuesFor(slot);
              const completedTasks = fields.filter((field) => values[field.key] === true).length;
              return <section className="task-card" key={slot.trackerId} aria-label={`${slot.name} checklist`}>
                <header className="task-card-header">
                  <span className="task-card-mark" aria-hidden="true">□</span>
                  <div className="task-card-title"><h2>{slot.name}</h2><p>{completedTasks} / {fields.length} DONE</p></div>
                  <span className="task-card-count">{completedTasks}/{fields.length}</span>
                </header>
                <div className="task-progress" role="progressbar" aria-valuemin={0} aria-valuemax={fields.length} aria-valuenow={completedTasks}>
                  <span style={{ width: `${fields.length ? (completedTasks / fields.length) * 100 : 0}%` }} />
                </div>
                <ul className="task-checklist">{fields.map((field) => {
                  const checked = values[field.key] === true;
                  return <li key={field.key} className={checked ? 'task-checklist-item task-checklist-item--done' : 'task-checklist-item'}>
                    <label><input type="checkbox" checked={checked} disabled={savingTracker || field.type !== 'toggle'} onChange={(event) => void toggleTaskField(slot, field.key, event.target.checked)} /><span>{field.label}</span></label>
                    <span className="task-item-action" aria-hidden="true">↗</span>
                  </li>;
                })}</ul>
              </section>;
            })}
          </div>
        ) : (
          <>
            <p className="mono-label home-caption">{activeTab.toUpperCase()}</p>
            <h1>{homeTabs.find((tab) => tab.id === activeTab)?.heading}</h1>
          </>
        )}
      </section>
      <nav className="bottom-tabs" aria-label="Main pages" role="tablist">
        {homeTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={!isProfile && activeTab === tab.id}
            className={`bottom-tab${!isProfile && activeTab === tab.id ? ' bottom-tab--active' : ''}`}
            onClick={() => selectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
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
