import { useState, type FormEvent } from 'react';
import { appApi, type TrackerType } from '../../auth/api';

type DraftTracker = { name: string; type: TrackerType };
const INITIAL_TRACKERS: DraftTracker[] = [{ name: 'Wake time', type: 'time' }, { name: 'Sleep time', type: 'time' }];

export function SetupWizard({ onComplete }: { onComplete: () => void }) {
  const [trackers, setTrackers] = useState<DraftTracker[]>(INITIAL_TRACKERS);
  const [routine, setRoutine] = useState({ wakeTime: '', sleepTime: '', workStart: '', workEnd: '', freeTime: '', existingHobbies: '' });
  const [weekStartsOn, setWeekStartsOn] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function updateTracker(index: number, field: keyof DraftTracker, value: string) {
    setTrackers((current) => current.map((tracker, i) => i === index ? { ...tracker, [field]: value } : tracker));
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      await appApi.setup({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', weekStartsOn, routine, trackers });
      onComplete();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save setup'); }
    finally { setBusy(false); }
  }
  return <main className="setup-page"><div className="setup-card"><p className="eyebrow">A QUIETER START</p><h1>Set up your rhythm.</h1><p className="body-copy">Rika starts quietly and learns from what you choose to log. Add only what you want to keep in view. Your routine helps place questions sensibly.</p>
    <form onSubmit={submit} className="setup-form">
      <section><div className="section-heading"><span>01</span><div><h2>Your routine</h2><p>These details are only used to place prompts.</p></div></div><div className="field-grid">
        <label>Usual wake time<input type="time" value={routine.wakeTime} onChange={(e) => setRoutine({ ...routine, wakeTime: e.target.value })} /></label>
        <label>Usual sleep time<input type="time" value={routine.sleepTime} onChange={(e) => setRoutine({ ...routine, sleepTime: e.target.value })} /></label>
        <label>Work starts<input type="time" value={routine.workStart} onChange={(e) => setRoutine({ ...routine, workStart: e.target.value })} /></label>
        <label>Work ends<input type="time" value={routine.workEnd} onChange={(e) => setRoutine({ ...routine, workEnd: e.target.value })} /></label>
        <label>Week begins<select value={weekStartsOn} onChange={(e) => setWeekStartsOn(Number(e.target.value))}><option value={1}>Monday</option><option value={0}>Sunday</option><option value={2}>Tuesday</option><option value={3}>Wednesday</option><option value={4}>Thursday</option><option value={5}>Friday</option><option value={6}>Saturday</option></select></label>
        <label className="wide">Free time<textarea value={routine.freeTime} onChange={(e) => setRoutine({ ...routine, freeTime: e.target.value })} placeholder="When do you usually have room in your day?" /></label>
        <label className="wide">Existing hobbies<textarea value={routine.existingHobbies} onChange={(e) => setRoutine({ ...routine, existingHobbies: e.target.value })} placeholder="Anything you already make time for?" /></label>
      </div></section>
      <section><div className="section-heading"><span>02</span><div><h2>Your trackers</h2><p>Each one is a single line in your daily plan.</p></div></div><div className="tracker-drafts">{trackers.map((tracker, index) => <div className="tracker-draft" key={index}><input aria-label="Tracker name" required maxLength={80} value={tracker.name} onChange={(e) => updateTracker(index, 'name', e.target.value)} /><select aria-label="Tracker type" value={tracker.type} onChange={(e) => updateTracker(index, 'type', e.target.value as TrackerType)}><option value="time">Time</option><option value="toggle">Activity</option><option value="numeric">Number</option><option value="note">Note</option></select><button type="button" className="icon-button" aria-label="Remove tracker" onClick={() => setTrackers((current) => current.filter((_, i) => i !== index))}>×</button></div>)}</div><button type="button" className="quiet-link" onClick={() => setTrackers((current) => [...current, { name: '', type: 'toggle' }])}>+ Add a tracker</button></section>
      {error && <p className="error" role="alert">{error}</p>}<button className="primary-button" disabled={busy || trackers.length === 0}>{busy ? 'Saving…' : 'Begin'}</button>
    </form>
  </div></main>;
}
