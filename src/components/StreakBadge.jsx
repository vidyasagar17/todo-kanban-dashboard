import { nextMilestone } from '../streaks.js';

// Flame + current streak. `atRisk` = streak alive but today isn't finished yet.
export default function StreakBadge({ streak, label }) {
  const { current, atRisk, todayDone } = streak;
  const next = nextMilestone(current);
  const title = [
    current ? `${current}-day streak` : 'No streak yet',
    todayDone ? 'today is done' : atRisk ? 'finish today’s tasks to keep it going' : null,
    next ? `${next - current} to the ${next}-day badge` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <span
      className={`streak-badge ${current ? 'is-live' : ''} ${atRisk ? 'is-at-risk' : ''}`}
      title={title}
    >
      <span className="streak-flame" aria-hidden="true">
        🔥
      </span>
      <strong>{current}</strong>
      <span className="streak-unit">{label ?? (current === 1 ? 'day' : 'days')}</span>
    </span>
  );
}
