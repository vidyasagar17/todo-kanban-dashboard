import { useState } from 'react';
import { addDays, formatShortDate, toLocalISO, todayLocalISO } from '../dates.js';
import { GRACE_DAYS, STREAK_DAYS, STREAK_MIN_PCT, canEditDay, dayStatus } from '../streaks.js';
import PastTaskForm from './PastTaskForm.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATUS_TEXT = {
  perfect: 'All done',
  partial: 'Counts toward streak',
  missed: `Under ${STREAK_MIN_PCT}%, no streak`,
  none: 'No tasks recorded',
};

// Month calendar of one person's daily history. Point at (or tap) a day to
// see what was done and what was missed. Missed tasks don't carry over to
// the next day, so this is where they stay visible.
export default function MissedCalendar({
  days,
  uid,
  name,
  onCompletePast,
  onAddPast,
  onAddPastRoutines,
  routineCount = 0,
}) {
  const todayISO = todayLocalISO();
  const today = new Date(`${todayISO}T00:00:00`);
  const oldest = addDays(today, -(STREAK_DAYS - 1));
  const [monthStart, setMonthStart] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(todayISO);
  const [hover, setHover] = useState(null);

  const byDate = new Map(days.filter((d) => d.uid === uid).map((d) => [d.date, d]));
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
  const lead = (monthStart.getDay() + 6) % 7; // Monday-first grid
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from({ length: monthEnd.getDate() }, (_, i) =>
      toLocalISO(new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1))
    ),
  ];

  const canPrev = monthEnd >= oldest && new Date(monthStart.getFullYear(), monthStart.getMonth(), 0) >= oldest;
  const canNext = monthStart < new Date(today.getFullYear(), today.getMonth(), 1);
  const shift = (n) => setMonthStart(new Date(monthStart.getFullYear(), monthStart.getMonth() + n, 1));

  const shownDate = hover ?? selected;
  const day = byDate.get(shownDate);
  const items = day?.items ?? [];
  const editable = Boolean(onCompletePast) && canEditDay(shownDate, todayISO);
  const addForm = editable && onAddPast && (
    <>
      <p className="calendar-group">Add a task</p>
      <PastTaskForm
        date={shownDate}
        empty={!items.length}
        routineCount={routineCount}
        onAdd={onAddPast}
        onAddRoutines={onAddPastRoutines}
      />
    </>
  );
  const missed = items.map((t, index) => ({ ...t, index })).filter((t) => t.status !== 'completed');
  const done = items.filter((i) => i.status === 'completed');
  const isToday = shownDate === todayISO;
  const statusFor = (date) => {
    if (date > todayISO) return 'none';
    const st = dayStatus(byDate.get(date));
    return date === todayISO && st === 'missed' ? 'none' : st; // today is still in progress
  };
  const shownStatus = statusFor(shownDate);

  return (
    <div className="chart-card calendar-card">
      <div className="chart-head">
        <h3>Calendar</h3>
        <div className="calendar-nav">
          <button type="button" className="icon-btn" disabled={!canPrev} onClick={() => shift(-1)} aria-label="Previous month">
            ‹
          </button>
          <strong>
            {monthStart.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </strong>
          <button type="button" className="icon-btn" disabled={!canNext} onClick={() => shift(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      <div className="calendar-body">
        <div>
          <div className="calendar-grid" onMouseLeave={() => setHover(null)}>
            {WEEKDAYS.map((w) => (
              <span key={w} className="calendar-weekday">
                {w}
              </span>
            ))}
            {cells.map((date, i) => {
              if (!date) return <span key={`gap-${i}`} />;
              const future = date > todayISO;
              const status = future ? 'none' : statusFor(date);
              return (
                <button
                  key={date}
                  type="button"
                  disabled={future}
                  className={[
                    'calendar-day',
                    `is-${status}`,
                    date === todayISO ? 'is-today' : '',
                    date === selected ? 'is-selected' : '',
                  ].join(' ')}
                  aria-label={`${formatShortDate(date)}: ${STATUS_TEXT[status]}`}
                  onMouseEnter={() => setHover(date)}
                  onFocus={() => setHover(date)}
                  onBlur={() => setHover(null)}
                  onClick={() => setSelected(date)}
                >
                  {Number(date.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span><i className="is-perfect" />All done</span>
            <span><i className="is-partial" />{STREAK_MIN_PCT}%+ (streak)</span>
            <span><i className="is-missed" />Under {STREAK_MIN_PCT}%</span>
            <span><i className="is-none" />No record</span>
          </div>
        </div>

        <div className="calendar-detail" aria-live="polite">
          <h4>
            {isToday ? 'Today' : formatShortDate(shownDate)} · {name}
          </h4>
          {!items.length ? (
            <>
              <p className="chart-note">🌱 Nothing recorded for this day.</p>
              {addForm}
            </>
          ) : (
            <>
              <div className="calendar-status">
                <span className={`status-chip is-${shownStatus}`}>{STATUS_TEXT[shownStatus]}</span>
                <span className="calendar-summary">
                  {day.completed} of {day.total} done
                </span>
              </div>
              <div className="bar calendar-bar">
                <div className="bar-fill" style={{ width: `${Math.round((day.completed / day.total) * 100)}%` }} />
              </div>
              {missed.length > 0 && (
                <>
                  <p className="calendar-group is-missed">{isToday ? 'Still to do' : 'Missed'}</p>
                  <ul className="calendar-tasks">
                    {missed.map((t) => (
                      <li key={t.index}>
                        <span>{t.title}</span>
                        <span className="calendar-pct">{t.progress}%</span>
                        {editable && (
                          <button
                            type="button"
                            className="btn-ghost btn-sm calendar-complete"
                            onClick={() => onCompletePast(shownDate, t.index)}
                            aria-label={`Mark “${t.title}” done`}
                          >
                            ✓ Mark done
                          </button>
                        )}
                        <span className="mini-bar" aria-hidden="true">
                          <span style={{ width: `${t.progress}%` }} />
                        </span>
                        {t.notes && <p className="calendar-note">{t.notes}</p>}
                      </li>
                    ))}
                  </ul>
                  {editable && (
                    <p className="calendar-edit-hint">The last {GRACE_DAYS} days can still be updated. Older days are locked.</p>
                  )}
                </>
              )}
              {done.length > 0 && (
                <>
                  <p className="calendar-group is-done">Completed</p>
                  <ul className="calendar-tasks is-done">
                    {done.map((t, i) => (
                      <li key={i}>
                        <span>{t.title}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {addForm}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
