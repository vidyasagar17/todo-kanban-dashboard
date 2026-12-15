import ChartCard from './ChartCard.jsx';
import { dayMap } from './chartUtils.js';
import { addDays, formatShortDate, toLocalISO, todayLocalISO } from '../dates.js';
import { STREAK_MIN_PCT, dayStatus } from '../streaks.js';

const WEEKS = 13; // about the 90 days of history that are loaded

// GitHub-style grid: one column per week (Mon–Sun), coloured by how the day went.
export default function Heatmap({ days, uid }) {
  const todayISO = todayLocalISO();
  const today = new Date(`${todayISO}T00:00:00`);
  const start = addDays(today, -((today.getDay() + 6) % 7) - 7 * (WEEKS - 1));
  const byDate = dayMap(days, uid);

  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const date = toLocalISO(addDays(start, i));
    if (date > todayISO) return { date, status: 'future' };
    let status = dayStatus(byDate.get(date));
    if (date === todayISO && status === 'missed') status = 'none'; // still in progress
    return { date, status, day: byDate.get(date) };
  });

  return (
    <ChartCard title="Activity · last 13 weeks">
      <div className="heatmap" role="img" aria-label="Daily completion over the last 13 weeks">
        {cells.map(({ date, status, day }) => (
          <span
            key={date}
            className={`heat-cell is-${status}`}
            title={
              status === 'future'
                ? undefined
                : `${formatShortDate(date)} · ${day?.total ? `${day.completed}/${day.total} done` : 'no record'}`
            }
          />
        ))}
      </div>
      <div className="calendar-legend">
        <span><i className="is-perfect" />All done</span>
        <span><i className="is-partial" />{STREAK_MIN_PCT}%+ (streak)</span>
        <span><i className="is-missed" />Under {STREAK_MIN_PCT}%</span>
        <span><i className="is-none" />No record</span>
      </div>
    </ChartCard>
  );
}
