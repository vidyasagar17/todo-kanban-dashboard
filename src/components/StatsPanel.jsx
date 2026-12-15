const RADIUS = 44;
const CIRC = 2 * Math.PI * RADIUS;

export default function StatsPanel({ tasks, periodLabel, className = '' }) {
  const total = tasks.length;
  const counts = {
    todo: tasks.filter((t) => t.status === 'todo').length,
    inprogress: tasks.filter((t) => t.status === 'inprogress').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  };
  const completionPct = total ? Math.round((counts.completed / total) * 100) : 0;
  const avgProgress = total
    ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / total)
    : 0;

  return (
    <section className={`tile stats-panel ${className}`}>
      <div className="tile-head">
        <span className="tile-label">{periodLabel === 'today' ? 'Today' : 'This week'}</span>
        <span className="tile-sub">{avgProgress}% average progress</span>
      </div>
      <div className="stats-ring-wrap">
        <svg className="stats-ring" viewBox="0 0 100 100" role="img" aria-label={`${completionPct}% of tasks completed ${periodLabel}`}>
          <circle className="ring-track" cx="50" cy="50" r={RADIUS} />
          <circle
            className="ring-fill"
            cx="50"
            cy="50"
            r={RADIUS}
            strokeDasharray={`${(completionPct / 100) * CIRC} ${CIRC}`}
          />
          <text x="50" y="48" className="ring-number">
            {completionPct}%
          </text>
          <text x="50" y="63" className="ring-caption">
            done
          </text>
        </svg>
        <p className="stats-summary">
          <strong>{counts.completed}</strong> of <strong>{total}</strong> tasks
          completed {periodLabel}
        </p>
      </div>

      <div className="stats-bars">
        <div className="stat-block">
          <div className="stat-label">
            <span>Average progress</span>
            <span>{avgProgress}%</span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${avgProgress}%` }} />
          </div>
        </div>

        <div className="stat-block">
          <div className="stat-label">
            <span>Task distribution</span>
            <span>{total} total</span>
          </div>
          <div className="bar distribution">
            {total > 0 ? (
              <>
                <div className="seg seg-completed" style={{ flex: counts.completed }} />
                <div className="seg seg-inprogress" style={{ flex: counts.inprogress }} />
                <div className="seg seg-todo" style={{ flex: counts.todo }} />
              </>
            ) : (
              <div className="seg seg-empty" style={{ flex: 1 }} />
            )}
          </div>
        </div>
      </div>

      <div className="stats-counts">
        <div className="count-chip">
          <span className="dot dot-todo" />
          To-do
          <strong>{counts.todo}</strong>
        </div>
        <div className="count-chip">
          <span className="dot dot-inprogress" />
          In Progress
          <strong>{counts.inprogress}</strong>
        </div>
        <div className="count-chip">
          <span className="dot dot-completed" />
          Completed
          <strong>{counts.completed}</strong>
        </div>
      </div>
    </section>
  );
}
