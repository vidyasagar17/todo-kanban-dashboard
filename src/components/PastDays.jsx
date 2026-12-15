import { useState } from 'react';
import { formatShortDate } from '../dates.js';
import { GRACE_DAYS, countsForStreak, editableDays } from '../streaks.js';
import PastTaskForm from './PastTaskForm.jsx';

const weekday = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

// Catch-up for the last few days on my daily board: tick off what's still
// open, add tasks to a day that was missed. Nothing here carries over to
// today; it only fixes those days' records (and so the streak).
export default function PastDays({ days, todayISO, routineCount, onComplete, onAdd, onAddRoutines }) {
  const dates = editableDays(todayISO);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const open = dates.filter((d) => byDate.get(d)?.items?.some((i) => i.status !== 'completed'));
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState(dates[0]);

  if (!open.length && !adding) {
    return (
      <button type="button" className="btn-ghost btn-sm catchup-open" onClick={() => setAdding(true)}>
        ↩ Missed a day? Fill in the last {GRACE_DAYS}
      </button>
    );
  }

  const picked = byDate.get(pick);
  return (
    <section className="catchup" aria-label="Catch up on recent days">
      <div className="catchup-head">
        <h2>Catch up</h2>
        <span className="catchup-summary">last {GRACE_DAYS} days</span>
      </div>
      <p className="catchup-hint">
        Away for a day or two? Tick off what you finished or add tasks to those days. They count toward your streak
        but don’t carry over to today.
      </p>

      {open.map((date) => {
        const day = byDate.get(date);
        return (
          <div key={date} className="catchup-day">
            <p className="catchup-day-title">
              {weekday(date)}
              <span className={countsForStreak(day) ? 'is-counts' : 'is-short'}>
                {day.completed} of {day.total} done
              </span>
            </p>
            <ul className="catchup-list">
              {day.items.map((t, index) =>
                t.status === 'completed' ? null : (
                  <li key={index}>
                    <div className="catchup-task">
                      <span className="catchup-title">{t.title}</span>
                      {t.notes && <span className="catchup-note">{t.notes}</span>}
                    </div>
                    <span className="catchup-pct">{t.progress}%</span>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => onComplete(date, index)}
                      aria-label={`Mark “${t.title}” done for ${formatShortDate(date)}`}
                    >
                      ✓ Mark done
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>
        );
      })}

      {adding ? (
        <div className="catchup-add">
          <div className="catchup-pick" role="group" aria-label="Day to add tasks to">
            {dates.map((date) => (
              <button
                key={date}
                type="button"
                className={`chip ${date === pick ? 'is-active' : ''}`}
                aria-pressed={date === pick}
                onClick={() => setPick(date)}
              >
                {weekday(date)}
                <small>{byDate.get(date)?.total ? `${byDate.get(date).completed}/${byDate.get(date).total}` : 'no record'}</small>
              </button>
            ))}
          </div>
          <PastTaskForm
            date={pick}
            empty={!picked?.items?.length}
            routineCount={routineCount}
            onAdd={onAdd}
            onAddRoutines={onAddRoutines}
          />
        </div>
      ) : (
        <button type="button" className="btn-ghost btn-sm" onClick={() => setAdding(true)}>
          + Add tasks to a past day
        </button>
      )}
    </section>
  );
}
