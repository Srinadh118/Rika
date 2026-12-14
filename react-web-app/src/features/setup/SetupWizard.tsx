import { useState, type FormEvent } from 'react';
import { appApi, type TrackerType } from '../../auth/api';

type Item = { name: string; type: TrackerType; emoji: string };
const routine = { wakeTime: '', sleepTime: '', workStart: '', workEnd: '', freeTime: '', existingHobbies: '' };
const categories = ['Routine', 'Hobby', 'New Habit'];
const guide = [
  { title: 'One question at a time.', copy: 'Rika brings the next useful thing into view, without asking you to plan your whole day.' },
  { title: 'Your week, as it happens.', copy: 'Each day gets a place in the week. Empty days are simply part of the record.' },
  { title: 'Start quietly.', copy: 'Rika begins with a gentle rhythm and learns from what you choose to log.' },
];
export function SetupWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0); const [times, setTimes] = useState(routine);
  const [category, setCategory] = useState(''); const [draft, setDraft] = useState(''); const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  function addItem() { const name = draft.trim(); if (!name) return; const emoji = ['🌱','📚','🎨','🏃','☕','🎧'][items.length % 6]; setItems([...items, { name, type: 'toggle', emoji }]); setDraft(''); }
  async function finish(event?: FormEvent) { event?.preventDefault(); setBusy(true); setError(''); try { await appApi.setup({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', weekStartsOn: 1, routine: times, trackers: [{ name: 'Wake time', type: 'time' }, { name: 'Sleep time', type: 'time' }, ...items.map(({ name, type }) => ({ name, type }))] }); onComplete(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save setup'); } finally { setBusy(false); } }
  const progress = step === 0 ? 20 : step === 1 ? 50 : 70 + (step - 2) * 15;
  return <main className="setup-page rika-surface"><div className="setup-progress"><span style={{ width: `${progress}%` }} /></div><div className="setup-card rika-setup">
    {step === 0 && <><p className="eyebrow">YOUR RHYTHM</p><h1>When does your day begin and end?</h1><p className="body-copy">A starting point, not a schedule to follow.</p><div className="field-grid"><label>Usual wake-up time<input type="time" value={times.wakeTime} onChange={e => setTimes({ ...times, wakeTime: e.target.value })}/></label><label>Usual sleep time<input type="time" value={times.sleepTime} onChange={e => setTimes({ ...times, sleepTime: e.target.value })}/></label></div><div className="setup-actions"><button className="quiet-link" onClick={() => setStep(1)}>Skip</button><button className="primary-button" onClick={() => setStep(1)}>Next</button></div></>}
    {step === 1 && <><p className="eyebrow">MAKE IT YOURS</p><h1>What do you want to track?</h1><p className="body-copy">Wake and sleep times are already tracked.</p><label className="visually-hidden" htmlFor="tracker-category">Choose a category</label><select id="tracker-category" className="styled-select" value={category} onChange={e => setCategory(e.target.value)}><option value="">Choose a category</option>{categories.map(value => <option key={value}>{value}</option>)}</select>{category && <><div className="tracker-add-row"><input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addItem())} placeholder="e.g. workouts"/><button className="primary-button" onClick={addItem}>Add more</button></div><div className="tracker-stack">{items.map((item, index) => <div className="tracker-stack-item" title={item.name} aria-label={`${item.emoji} ${item.name}`} style={{ transform: `translateX(${index * 8}px)`, zIndex: items.length-index }} key={`${item.name}-${index}`}><span>{item.emoji}</span></div>)}</div></>}<div className="setup-actions"><button className="quiet-link" onClick={() => setStep(0)}>Back</button><button className="primary-button" onClick={() => setStep(2)}>Next</button></div></>}
    {step >= 2 && step <= 4 && <><p className="eyebrow">HOW RIKA WORKS · {step - 1} OF 3</p><div className="guide-visual" aria-hidden="true">{step === 2 ? <div className="guide-question"><span>RIKA ASKS</span><b>What time did you wake up?</b><i>07:15</i></div> : step === 3 ? <div className="guide-week">{['M','T','W','T','F','S','S'].map((day, i) => <span key={i}>{day}<b>{i < 3 ? '·' : ''}</b></span>)}</div> : <div className="guide-mark">r</div>}</div><h1>{guide[step-2].title}</h1><p className="body-copy">{guide[step-2].copy}</p><div className="setup-actions">{step > 2 ? <button className="quiet-link" onClick={() => setStep(step-1)}>Back</button> : <span/>}<button className="primary-button" disabled={busy} onClick={() => step < 4 ? setStep(step+1) : void finish()}>{step < 4 ? 'Next' : busy ? 'Starting…' : 'Begin'}</button></div></>}
    {error && <p className="error" role="alert">{error}</p>}
  </div></main>;
}
