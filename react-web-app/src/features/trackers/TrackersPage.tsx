import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { trackerApi, type Tracker, type TrackerType } from '../../auth/api';

const TYPES: { value: TrackerType; label: string }[] = [{ value: 'time', label: 'Time' }, { value: 'toggle', label: 'Activity' }, { value: 'numeric', label: 'Number' }, { value: 'note', label: 'Note' }];
export function TrackersPage() {
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<TrackerType>('toggle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() { setTrackers(await trackerApi.list()); }
  useEffect(() => { void load().catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load trackers')); }, []);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { await trackerApi.create({ name, type }); setName(''); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not add tracker'); } finally { setBusy(false); } }
  async function archive(id: string) { setBusy(true); try { await trackerApi.archive(id); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not archive tracker'); } finally { setBusy(false); } }
  return <main className="day-shell"><header className="app-header"><Link to="/app" className="wordmark"><span className="brand-mark">r</span><span>Rika</span></Link><nav><Link to="/app/week">This week</Link></nav></header><section className="trackers-page"><p className="eyebrow">YOUR PLAN</p><h1>Trackers</h1><p className="body-copy">A tracker is one line in the day. Retiring one keeps its history.</p>
    <form className="tracker-create" onSubmit={submit}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="What would you like to track?" maxLength={80} required /><select value={type} onChange={(e) => setType(e.target.value as TrackerType)}>{TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><button className="primary-button" disabled={busy}>Add</button></form>
    {error && <p className="error" role="alert">{error}</p>}<div className="tracker-list">{trackers.map((tracker) => <article className="tracker-item" key={tracker._id}><div><h2>{tracker.name}</h2><p>{TYPES.find((item) => item.value === tracker.type)?.label} · every day</p></div><button className="quiet-link" disabled={busy} onClick={() => void archive(tracker._id)}>Retire</button></article>)}{trackers.length === 0 && <p className="muted">No active trackers.</p>}</div>
  </section></main>;
}
