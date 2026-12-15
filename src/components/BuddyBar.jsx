import { currentTasksFor, summarize } from '../storage.js';
import StreakBadge from './StreakBadge.jsx';

function Meter({ label, tasks }) {
  const { completed, total, avg } = summarize(tasks);
  return (
    <span className="buddy-meter">
      <span className="stat-label">
        <span>{label}</span>
        <span>
          {completed}/{total} done · {avg}%
        </span>
      </span>
      <span className="bar">
        <span className="bar-fill" style={{ width: `${avg}%` }} />
      </span>
    </span>
  );
}

export default function BuddyBar({ members, myUid, viewingUid, onView, className = '' }) {
  return (
    <section className={`buddy-bar ${className}`} aria-label="Study buddies">
      {members.map((m) => (
        <button
          key={m.uid}
          type="button"
          className={`buddy-card ${m.uid === viewingUid ? 'active' : ''}`}
          aria-pressed={m.uid === viewingUid}
          onClick={() => onView(m.uid)}
        >
          <span className="buddy-name">
            {m.name}
            {m.uid === myUid && <span className="buddy-you">you</span>}
            <StreakBadge streak={m.streak} />
          </span>
          <Meter label="Today" tasks={currentTasksFor(m.tasks, 'daily')} />
          <Meter label="This week" tasks={currentTasksFor(m.tasks, 'weekly')} />
        </button>
      ))}
      {members.length < 2 && (
        <p className="buddy-card buddy-waiting">
          Your buddy will appear here after they sign in.
        </p>
      )}
    </section>
  );
}
