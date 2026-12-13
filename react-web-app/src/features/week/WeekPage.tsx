import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { appApi, type Week } from '../../auth/api';

const dateTitle = (value: string) => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`));
const valueText = (value: unknown) => typeof value === 'boolean' ? 'logged' : String(value);
const shiftWeek = (value: string, amount: number) => { const date = new Date(`${value}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + amount * 7); return date.toISOString().slice(0, 10); };

export function WeekPage() {
  const [week, setWeek] = useState<Week | null>(null);
  const [start, setStart] = useState<string | undefined>();
  const [error, setError] = useState('');
  useEffect(() => { setError(''); appApi.week(start).then(setWeek).catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load week')); }, [start]);
  return <main className="day-shell"><header className="app-header"><Link to="/app" className="wordmark"><span className="brand-mark">r</span><span>Rika</span></Link><nav><Link to="/app/trackers">Trackers</Link></nav></header>
    <section className="week-page"><p className="eyebrow">THE WEEK, AS IT WAS LOGGED</p><h1>{week ? `${dateTitle(week.weekStart)} — ${dateTitle(week.weekEnd)}` : 'This week'}</h1><div className="week-controls"><button className="quiet-link" disabled={!week} onClick={() => week && setStart(shiftWeek(week.weekStart, -1))}>← Previous week</button><button className="quiet-link" disabled={!week || week.isCurrentWeek} onClick={() => setStart(undefined)}>Current week</button></div>
      {error && <p className="error" role="alert">{error}</p>}{week && <div className="week-reading">{week.days.map((day) => {
        const hasContent = day.entriesCount > 0 || day.notesCount > 0;
        const logged = day.slots.flatMap((slot) => slot.entries.map((entry) => `${slot.name}: ${valueText(entry.value)}`));
        const today = week.days.find((item) => item.isToday)?.date;
        const canOpen = week.isCurrentWeek && !!today && day.date <= today;
        return <article className={`week-line ${!hasContent ? 'quiet-day' : ''}`} key={day.date}><div><p className="week-date">{dateTitle(day.date)}</p><p className="week-summary">{hasContent ? [...logged, `${day.notesCount ? `${day.notesCount} note${day.notesCount > 1 ? 's' : ''}` : ''}`].filter(Boolean).join(' · ') : 'No entries'}</p></div>{canOpen ? <Link className="week-open" to={`/app/day/${day.date}`}>Open</Link> : <span className="week-open">{week.isCurrentWeek && day.isToday === false && day.date > (week.days.find((item) => item.isToday)?.date || '') ? 'Ahead' : 'Read only'}</span>}</article>;
      })}</div>}
      <p className="week-footnote">No score or streak. Just the record.</p>
    </section>
  </main>;
}
