import { formatShortDate } from '../dates.js';
import { STREAK_MIN_PCT, countsForStreak, tasksNeeded } from '../streaks.js';

// Shown on my daily board while the previous day can still be updated:
// unfinished tasks from that day, with a button to tick each one off.
// Missed tasks never come back to today's board; this only fixes the record.
export default function YesterdayCatchUp({ day, onComplete }) {
  if (!day?.items?.length) return null;
  const open = day.items.map((t, index) => ({ ...t, index })).filter((t) => t.status !== 'completed');
  if (!open.length) return null;

  const counts = countsForStreak(day);
  const needed = tasksNeeded(day);

  return (
    <section className="catchup" aria-label="Yesterday's unfinished tasks">
      <div className="catchup-head">
        <h2>Yesterday · {formatShortDate(day.date)}</h2>
        <span className="catchup-summary">
          {day.completed} of {day.total} done
        </span>
      </div>
      <p className="catchup-hint">
        {counts
          ? 'Finished something after midnight? Tick it off to update yesterday. These tasks don’t carry over to today.'
          : `Finish ${needed} more to keep your streak alive (${STREAK_MIN_PCT}% counts). These tasks don’t carry over to today.`}
      </p>
      <ul className="catchup-list">
        {open.map((t) => (
          <li key={t.index}>
            <div className="catchup-task">
              <span className="catchup-title">{t.title}</span>
              {t.notes && <span className="catchup-note">{t.notes}</span>}
            </div>
            <span className="catchup-pct">{t.progress}%</span>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onComplete(day.date, t.index)}
              aria-label={`Mark “${t.title}” done for ${formatShortDate(day.date)}`}
            >
              ✓ Mark done
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
