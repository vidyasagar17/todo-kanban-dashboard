import { MILESTONES, STREAK_MIN_PCT, nextMilestone } from '../streaks.js';

const R = 52;
const CIRC = 2 * Math.PI * R;
const MEDAL_COLORS = ['#d98b4a', '#c3ccd9', '#fbbf24', '#34d399', '#60a5fa', '#c084fc'];

// Flame size/glow grows with the streak: 0 = cold, then 3 / 14 / 30 days.
export function flameTier(n) {
  return n >= 30 ? 3 : n >= 14 ? 2 : n >= 3 ? 1 : 0;
}

export function Medal({ days, earned, index }) {
  return (
    <div
      className={`medal ${earned ? 'is-earned' : ''}`}
      style={{ '--medal': MEDAL_COLORS[index % MEDAL_COLORS.length] }}
      title={earned ? `${days}-day streak badge earned` : `Reach a ${days}-day streak to unlock`}
    >
      <span className="medal-disc">
        <strong>{days}</strong>
        <small>days</small>
      </span>
      <span className="medal-state" aria-hidden="true">
        {earned ? '✓' : '🔒'}
      </span>
    </div>
  );
}

// The headline card: current streak with a ring toward the next badge, the
// status for today, and all milestone badges.
export default function StreakHero({ streak }) {
  const { current, best, needed, todayDone, atRisk } = streak;
  const next = nextMilestone(current);
  const pct = next ? current / next : 1; // progress toward the next badge

  const status = todayDone
    ? 'Today counts — nice work 🎉'
    : needed
      ? `Complete ${needed} more task${needed === 1 ? '' : 's'} today${atRisk ? ' to keep it going' : ' to start a streak'}`
      : `Complete ${STREAK_MIN_PCT}% of today’s tasks to ${atRisk ? 'keep it going' : 'start a streak'}`;

  return (
    <div className={`streak-hero tier-${flameTier(current)} ${current ? 'is-live' : ''}`}>
      <div className="hero-ring">
        <svg viewBox="0 0 120 120" role="img" aria-label={`${current}-day streak`}>
          <circle className="ring-track" cx="60" cy="60" r={R} />
          <circle
            className="hero-ring-fill"
            cx="60"
            cy="60"
            r={R}
            strokeDasharray={`${pct * CIRC} ${CIRC}`}
          />
        </svg>
        <span className={`hero-flame ${atRisk ? 'is-at-risk' : ''}`} aria-hidden="true">
          🔥
        </span>
      </div>

      <div className="hero-text">
        <span className="tile-label">Current streak</span>
        <h2 className="hero-number">
          {current} <small>{current === 1 ? 'day' : 'days'}</small>
        </h2>
        <p className="hero-status">{status}</p>
        <p className="hero-next">
          {next
            ? `${next - current} more day${next - current === 1 ? '' : 's'} to the ${next}-day badge`
            : 'Every badge earned — legendary.'}
          {best > current && ` · best ever ${best}`}
        </p>
      </div>

      <div className="medals" aria-label="Streak badges">
        {MILESTONES.map((m, i) => (
          <Medal key={m} days={m} index={i} earned={best >= m} />
        ))}
      </div>
    </div>
  );
}
