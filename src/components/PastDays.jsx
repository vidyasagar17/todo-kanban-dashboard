import { useState } from 'react';
import { GRACE_DAYS, countsForStreak, editableDays } from '../streaks.js';
import PastTaskForm from './PastTaskForm.jsx';
import PastProgress from './PastProgress.jsx';

const weekday = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

// Catch-up for the last few days on my daily board: update progress on
// what's still open, add tasks to a day that was missed. Nothing here carries over to
// today; it only fixes those days' records (and so the streak).
export default function PastDays({ days, todayISO, routineCount, onProgress, onAdd, onAddRoutines }) {
  const dates = editableDays(todayISO);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const open = dates.filter((d) => byDate.get(d)?.items?.some((i) => i.status !== 'completed'));
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pick, setPick] = useState(dates[0]);
  const openTasks = open.reduce(
    (n, d) => n + byDate.get(d).items.filter((i) => i.status !== 'completed').length,
    0
  );

  // Collapsed by default so today's board stays first. Open it to catch up.
  if (!expanded && !adding) {
    return (
      <section className="tile catchup-summary-tile" aria-label="Catch up on recent days">
        <div>
          <span className="tile-label">Catch up</span>
          <p className="catchup-summary-text">
            {openTasks
              ? `${openTasks} open task${openTasks === 1 ? '' : 's'} across ${open.length} recent day${open.length === 1 ? '' : 's'}`
              : `Missed a day? Fill in the last ${GRACE_DAYS}.`}
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost btn-sm"
          aria-expanded="false"
          onClick={() => {
            setExpanded(true);
            if (!openTasks) setAdding(true);
          }}
        >
          {openTasks ? 'Review' : 'Add tasks'}
        </button>
      </section>
    );
  }

  const picked = byDate.get(pick);
  return (
    <section className="tile catchup" aria-label="Catch up on recent days">
      <div className="catchup-head">
        <h2>Catch up</h2>
        <span className="catchup-summary">last {GRACE_DAYS} days</span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Collapse catch up"
          onClick={() => {
            setExpanded(false);
            setAdding(false);
          }}
        >
          ✕
        </button>
      </div>
      <p className="catchup-hint">
        Away for a day or two? Update progress on what you did or add tasks to those days. They count toward your streak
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
                    <PastProgress
                      title={t.title}
                      progress={t.progress}
                      onSet={(p) => onProgress(date, index, p)}
                    />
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
