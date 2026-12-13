import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { appApi, type Day, type DaySlot } from '../../auth/api';

const REASONS = [{ id: 'sick', label: 'Sick' }, { id: 'busy', label: 'Busy' }, { id: 'away', label: 'Away' }, { id: 'no_reason', label: 'No reason' }];
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${value}T12:00:00`));
const valueLabel = (value: unknown) => typeof value === 'boolean' ? (value ? 'Logged' : 'Not logged') : String(value);

export function DayPage() {
  const { date: routeDate } = useParams();
  const [day, setDay] = useState<Day | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [note, setNote] = useState('');
  const [skipOpen, setSkipOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true); setError('');
    try { setDay(await appApi.day(routeDate)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load this day'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [routeDate]);

  const questionSlot = useMemo(() => day?.question ? day.slots.find((slot) => slot.trackerId === day.question?.trackerId) || null : null, [day]);
  const selectedSlot = day?.slots.find((slot) => slot.trackerId === selectedId) || null;
  const activeSlot = day?.isToday ? questionSlot : selectedSlot;

  async function updateDay(action: () => Promise<Day>) {
    setBusy(true); setError('');
    try { setDay(await action()); setAnswer(''); setSkipOpen(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save'); }
    finally { setBusy(false); }
  }
  async function submitEntry(event: FormEvent) {
    event.preventDefault();
    if (!day || !activeSlot) return;
    const value = activeSlot.type === 'numeric' ? Number(answer) : answer.trim();
    if (activeSlot.type === 'numeric' && (answer.trim() === '' || !Number.isFinite(value))) { setError('Enter a valid number.'); return; }
    await updateDay(() => appApi.log(day.date, activeSlot.trackerId, value));
    setSelectedId(null);
  }
  async function addNote(event: FormEvent) {
    event.preventDefault(); if (!day || !note.trim()) return;
    await updateDay(() => appApi.addNote(day.date, note)); setNote('');
  }
  async function acknowledge() {
    if (!day || !activeSlot) return;
    await updateDay(() => appApi.acknowledge(day.date, activeSlot.trackerId));
  }
  async function skip(reason: string) {
    if (!day || !activeSlot) return;
    await updateDay(() => appApi.skip(day.date, activeSlot.trackerId, reason)); setSelectedId(null);
  }
  async function review(slot: DaySlot, resolution: 'same_event' | 'separate_events') {
    if (!day) return;
    await updateDay(() => appApi.reviewCollision(day.date, slot.trackerId, resolution));
  }

  if (loading) return <main className="loading-state">Opening the day…</main>;
  if (!day) return <main className="loading-state"><p>{error || 'Could not open this day.'}</p><button className="quiet-link" onClick={() => void load()}>Try again</button></main>;
  const heading = day.isToday ? 'Today' : formatDate(day.date);

  return <main className="day-shell">
    <header className="app-header"><Link to="/app" className="wordmark"><span className="brand-mark">r</span><span>Rika</span></Link><nav><Link to="/app/week">This week</Link><Link to="/app/trackers">Trackers</Link></nav></header>
    <div className="day-date"><span className="eyebrow">{day.isToday ? 'THE DAY IS OPEN' : 'THIS WEEK'}</span><p>{heading}</p></div>

    <section className="question-card" aria-live="polite">
      {activeSlot ? <>
        <p className="eyebrow">{activeSlot.state === 'unlogged' ? 'BEFORE YOU OPENED IT — UNLOGGED' : activeSlot.state === 'acknowledged' ? 'BACKFILL, IF YOU WANT' : 'ONE THING AT A TIME'}</p>
        <h1>{day.isToday ? day.question?.prompt : activeSlot.name}</h1>
        {!day.isToday && <p className="body-copy">This day is still within the current week. Add what you remember, or leave it unlogged.</p>}
        {activeSlot.type === 'toggle' ? <div className="answer-actions"><button className="primary-button" disabled={busy} onClick={() => void updateDay(() => appApi.log(day.date, activeSlot.trackerId, true))}>Done</button></div> : <form className="answer-form" onSubmit={submitEntry}>
          {activeSlot.type === 'time' && <input aria-label="Time" type="time" autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} required />}
          {activeSlot.type === 'numeric' && <input aria-label="Amount" type="number" step="any" autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} required />}
          {activeSlot.type === 'note' && <textarea aria-label="Note" autoFocus maxLength={2000} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Write a few words…" required />}
          <button className="primary-button" disabled={busy || !answer.trim()}>{busy ? 'Saving…' : activeSlot.type === 'time' ? 'Log time' : activeSlot.type === 'numeric' ? 'Log amount' : 'Keep this note'}</button>
        </form>}
        <div className="secondary-actions">{activeSlot.state === 'unseen' && <button className="quiet-link" disabled={busy} onClick={() => void acknowledge()}>I got it</button>}{!skipOpen ? <button className="quiet-link" disabled={busy} onClick={() => setSkipOpen(true)}>Skip for today</button> : <div className="reason-picker" aria-label="Choose a reason">{REASONS.map((reason) => <button key={reason.id} className="reason-chip" disabled={busy} onClick={() => void skip(reason.id)}>{reason.label}</button>)}<button className="quiet-link" onClick={() => setSkipOpen(false)}>Cancel</button></div>}</div>
      </> : <><p className="eyebrow">{day.isToday ? 'A QUIET MOMENT' : 'A DAY IN THE RECORD'}</p><h1>{day.isToday ? 'Nothing else to ask right now.' : 'No entries'}</h1><p className="body-copy">{day.isToday ? 'The line stays open. Come back when there is something to log.' : 'An empty day is just an empty day.'}</p></>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>

    <div className="day-tools"><button className="quiet-link" onClick={() => setExpanded(!expanded)}>{expanded ? 'Close today’s line' : 'Review today’s line'}</button><details className="note-affordance"><summary>Something unplanned?</summary><form onSubmit={addNote}><textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="A note worth keeping…" /><button className="text-submit" disabled={busy || !note.trim()}>Keep note</button></form></details></div>

    {expanded && <section className="line-review"><h2>{day.isToday ? 'Today’s line' : 'Entries for this day'}</h2>{day.slots.length === 0 && <p className="muted">No trackers were planned for this day.</p>}{day.slots.map((slot) => <article className="line-row" key={slot.trackerId}>
      <button className="line-select" onClick={() => { setSelectedId(slot.trackerId); setAnswer(''); }} disabled={day.isToday && slot.state !== 'acknowledged' && slot.state !== 'unlogged'}><span>{slot.name}</span><small>{slot.state === 'resolved' ? slot.resolution === 'skipped' ? `Skipped · ${slot.skipReason?.replace('_', ' ')}` : slot.entries.map((entry) => valueLabel(entry.value)).join(' · ') : slot.state === 'acknowledged' ? 'Acknowledged, not done' : slot.state === 'unlogged' ? 'Before you opened it — unlogged' : 'Not asked yet'}</small></button>
      {slot.needsReview && <div className="conflict-review"><p>Two devices logged this slot. Both entries are kept.</p><div>{slot.entries.map((entry) => <span key={entry.entryId}>{valueLabel(entry.value)} · {entry.deviceId || 'unknown device'}</span>)}</div><button onClick={() => void review(slot, 'same_event')}>Same event</button><button onClick={() => void review(slot, 'separate_events')}>Separate events</button></div>}
      {slot.collisionResolution && <p className="muted">Reviewed as {slot.collisionResolution === 'same_event' ? 'one event' : 'separate events'}; original records are retained.</p>}
    </article>)}{day.notes.map((item) => <p className="note-record" key={item.noteId}>{item.text}</p>)}</section>}
  </main>;
}
