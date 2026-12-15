import { formatShortDate, todayLocalISO } from '../dates.js';
import { canEditWeek } from '../streaks.js';

// Recent finished weeks of the weekly board. Missed weekly tasks don't carry
// over, so this is where they stay visible. Last week can still be updated.
export default function WeeklyHistory({ weeks, name, onCompletePast }) {
  const todayISO = todayLocalISO();
  return (
    <div className="chart-card weekly-card">
      <div className="chart-head">
        <h3>Weekly history</h3>
        <span className="calendar-summary">{name}</span>
      </div>
      {!weeks.length ? (
        <p className="chart-note">🌱 Finished weeks appear here after the first Sunday.</p>
      ) : (
        <ul className="weekly-list">
          {weeks.map((w) => {
            const missed = w.items.map((t, index) => ({ ...t, index })).filter((t) => t.status !== 'completed');
            const editable = Boolean(onCompletePast) && canEditWeek(w.weekEnd, todayISO);
            return (
              <li key={w.weekEnd}>
                <details open={editable && missed.length > 0}>
                  <summary>
                    <span className="weekly-label">Week ending {formatShortDate(w.weekEnd)}</span>
                    <span className="bar weekly-bar" aria-hidden="true">
                      <span className="bar-fill" style={{ width: `${w.pct}%` }} />
                    </span>
                    <span className="weekly-count">
                      {w.completed}/{w.total}
                    </span>
                  </summary>
                  {missed.length === 0 ? (
                    <p className="chart-note">🎉 Everything done.</p>
                  ) : (
                    <ul className="calendar-tasks">
                      {missed.map((t) => (
                        <li key={t.index}>
                          <span>{t.title}</span>
                          <span className="calendar-pct">{t.progress}%</span>
                          {editable && (
                            <button
                              type="button"
                              className="btn-ghost btn-sm calendar-complete"
                              onClick={() => onCompletePast(w.weekEnd, t.index)}
                              aria-label={`Mark “${t.title}” done`}
                            >
                              ✓ Mark done
                            </button>
                          )}
                          {t.notes && <p className="calendar-note">{t.notes}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
