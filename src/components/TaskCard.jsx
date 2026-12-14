import { useState } from 'react';
import { formatShortDate, todayLocalISO, tomorrowLocalISO } from '../dates.js';

const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

export default function TaskCard({ task, onEdit, onDelete, onProgress, readOnly }) {
  // While the pointer is on the slider, disable card dragging so moving
  // the slider thumb doesn't start an HTML5 drag of the whole card.
  const [dragBlocked, setDragBlocked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  const today = todayLocalISO();

  let dueLabel;
  if (task.dueDate === today) {
    dueLabel = 'Due today';
  } else if (task.dueDate === tomorrowLocalISO()) {
    dueLabel = 'Due tomorrow';
  } else {
    dueLabel = `Due by ${formatShortDate(task.dueDate)}`;
  }

  return (
    <article
      className={[
        'task-card',
        `priority-${task.priority}`,
        task.status === 'completed' ? 'is-completed' : '',
        dragging ? 'is-dragging' : '',
        readOnly ? 'is-readonly' : '',
      ].join(' ')}
      draggable={!readOnly && !dragBlocked}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id);
        e.dataTransfer.effectAllowed = 'move';
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
    >
      <div className="task-top">
        <span className={`priority-badge priority-${task.priority}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        {!readOnly && (
          <div className="task-actions">
            <button className="icon-btn" title="Edit" onClick={() => onEdit(task)}>
              ✎
            </button>
            <button className="icon-btn" title="Delete" onClick={() => onDelete(task.id)}>
              ✕
            </button>
          </div>
        )}
      </div>

      <h3 className="task-title">{task.title}</h3>

      {task.notes && (
        <p
          className={`task-notes ${notesOpen ? 'is-open' : ''}`}
          title={notesOpen ? 'Click to collapse' : 'Click to expand'}
          onClick={() => setNotesOpen((o) => !o)}
        >
          {task.notes}
        </p>
      )}

      {task.status !== 'completed' && (
        <p className="task-due">
          {task.routine ? `${dueLabel} · routine` : dueLabel}
        </p>
      )}

      <div className="task-progress">
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={task.progress}
          aria-label="Task progress"
          disabled={readOnly}
          style={{ '--fill': `${task.progress}%` }}
          onChange={(e) => onProgress(task.id, Number(e.target.value))}
          onPointerDown={() => setDragBlocked(true)}
          onPointerUp={() => setDragBlocked(false)}
          onLostPointerCapture={() => setDragBlocked(false)}
        />
        <span className="task-progress-value">{task.progress}%</span>
      </div>
    </article>
  );
}
