import { addDays, toLocalISO, todayLocalISO } from '../dates.js';
import { dayStatus, nextMilestone } from '../streaks.js';

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Bento tile: current streak, the last 7 days as dots, and what to do next.
// Replaces the old "streak day secured" banner.
export default function StreakTile({ className = '', streak, days, uid, mine, perfect }) {
  const todayISO = todayLocalISO();
  const today = new Date(`${todayISO}T00:00:00`);
  const byDate = new Map(days.filter((d) => d.uid === uid).map((d) => [d.date, d]));
  const dots = Array.from({ length: 7 }, (_, i) => {
    const date = toLocalISO(addDays(today, i - 6));
    const status =
      date === todayISO ? (streak.todayDone ? (perfect ? 'perfect' : 'partial') : 'none') : dayStatus(byDate.get(date));
    return { date, status, letter: LETTERS[new Date(`${date}T00:00:00`).getDay()], isToday: date === todayISO };
  });

  const next = nextMilestone(streak.current);
  let message;
  if (streak.todayDone) {
    message = perfect
      ? 'Perfect day. Every task done.'
      : mine
        ? 'Streak day secured. Finish the rest for a perfect day.'
        : 'Streak day secured today.';
  } else if (streak.needed > 0) {
    message = `${mine ? 'Finish' : 'Needs'} ${streak.needed} more task${streak.needed === 1 ? '' : 's'} today to ${
      streak.atRisk ? 'keep the streak alive' : 'start a streak'
    }.`;
  } else {
    message = streak.atRisk ? 'Add and complete a task to keep it going.' : 'Complete a task to start a streak.';
  }

  return (
    <section className={`tile streak-tile ${streak.current ? 'is-live' : ''} ${className}`} aria-label="Streak">
      <div className="tile-head">
        <span className="tile-label">Streak</span>
        {next && streak.current > 0 && <span className="tile-sub">{next - streak.current} to {next}-day badge</span>}
      </div>
      <div className="streak-tile-main">
        <span className="streak-tile-flame" aria-hidden="true">🔥</span>
        <strong className="streak-tile-number">{streak.current}</strong>
        <span className="streak-tile-unit">{streak.current === 1 ? 'day' : 'days'}</span>
      </div>
      <p className="streak-tile-message">{message}</p>
      <ol className="streak-dots" aria-label="Last 7 days">
        {dots.map((d) => (
          <li key={d.date} className={`is-${d.status} ${d.isToday ? 'is-today' : ''}`} title={`${d.date}: ${d.status}`}>
            <span className="streak-dot" />
            <span className="streak-dot-letter">{d.letter}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
