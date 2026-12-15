import { formatShortDate, tomorrowLocalISO } from '../dates.js';

const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

export default function UpcomingSection({
  tasks,
  board,
  onPlanNext,
  onMoveToCurrent,
  onEdit,
  onDelete,
  readOnly,
  className = '',
}) {
  const nextLabel = board === 'daily' ? 'Schedule for tomorrow' : 'Plan for next week';
  const moveLabel = board === 'daily' ? 'Move to today' : 'Move to this week';
  const tomorrow = tomorrowLocalISO();

  return (
    <section className={`upcoming-section tile ${className}`}>
      <div className="upcoming-header">
        <div className="upcoming-title-wrap">
          <h2>Upcoming</h2>
          <span className="column-count">{tasks.length}</span>
          <span className="upcoming-subtitle">
            Scheduled for later — excluded from {board === 'daily' ? "today's" : "this week's"} stats
          </span>
        </div>
        {!readOnly && (
          <button type="button" className="btn-ghost btn-sm" onClick={onPlanNext}>
            + {nextLabel}
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <p className="upcoming-empty">
          No upcoming tasks scheduled.
          {!readOnly && ` Use “+ ${nextLabel}” to queue tasks ahead of time.`}
        </p>
      ) : (
        <div className="upcoming-grid">
          {tasks.map((task) => {
            const whenLabel =
              task.dueDate === tomorrow ? 'Tomorrow' : formatShortDate(task.dueDate);
            return (
              <article key={task.id} className={`upcoming-card priority-${task.priority}`}>
                <div className="upcoming-card-top">
                  <span className={`priority-badge priority-${task.priority}`}>
                    {PRIORITY_LABELS[task.priority]}
                  </span>
                  <span className="upcoming-date-chip">{whenLabel}</span>
                </div>
                <h3 className="task-title">{task.title}</h3>
                {task.notes && <p className="task-notes is-open">{task.notes}</p>}
                {!readOnly && (
                  <div className="upcoming-card-actions">
                    <button
                      type="button"
                      className="btn-inline"
                      onClick={() => onMoveToCurrent(task.id)}
                    >
                      {moveLabel}
                    </button>
                    <div className="upcoming-icon-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit"
                        onClick={() => onEdit(task)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete"
                        onClick={() => onDelete(task.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
