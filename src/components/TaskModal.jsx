import { useEffect, useState } from 'react';
import {
  dueDateFor,
  formatShortDate,
  nextPeriodDueDateFor,
  todayLocalISO,
} from '../dates.js';

export const NOTES_MAX = 1000;

export default function TaskModal({
  task,
  board,
  boardLabel,
  defaultRoutine,
  defaultDueDate,
  onSave,
  onClose,
}) {
  const currentPeriodDue = dueDateFor(board, new Date());
  const nextPeriodDue = nextPeriodDueDateFor(board);
  const initialDue = task?.dueDate ?? defaultDueDate ?? currentPeriodDue;
  const isPreset = initialDue === currentPeriodDue || initialDue === nextPeriodDue;

  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [priority, setPriority] = useState(task?.priority ?? 'medium');
  const [routine, setRoutine] = useState(task?.routine ?? defaultRoutine ?? true);
  const [dueDate, setDueDate] = useState(initialDue);
  const [customOpen, setCustomOpen] = useState(!isPreset);

  const period = board === 'daily' ? 'day' : 'week';
  const thisPeriod = board === 'daily' ? 'today' : 'this week';
  const currentLabel = board === 'daily' ? 'Today' : 'This week';
  const nextLabel = board === 'daily' ? 'Tomorrow' : 'Next week';

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave({
      title: trimmed,
      notes: notes.trim(),
      priority,
      routine,
      dueDate: routine ? currentPeriodDue : dueDate || currentPeriodDue,
    });
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{task ? 'Edit Task' : `New ${boardLabel} Task`}</h2>

        <label>
          Title
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs to be done?"
            required
          />
        </label>

        <label>
          <span>
            Notes <span className="label-hint">optional</span>
          </span>
          <textarea
            value={notes}
            maxLength={NOTES_MAX}
            rows={3}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Extra details, links, what 'done' looks like…"
          />
          <span className="field-count">
            {notes.length}/{NOTES_MAX}
          </span>
        </label>

        <label>
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>

        <div className="modal-field">
          <span>Type</span>
          <div className="type-toggle">
            <button
              type="button"
              className={routine ? 'active' : ''}
              onClick={() => setRoutine(true)}
            >
              Routine
              <span className="type-caption">repeats every {period}</span>
            </button>
            <button
              type="button"
              className={!routine ? 'active' : ''}
              onClick={() => setRoutine(false)}
            >
              One-off
              <span className="type-caption">just for {thisPeriod} or a date</span>
            </button>
          </div>
        </div>

        {!routine && (
          <div className="modal-field">
            <span>Schedule for</span>
            <div className="type-toggle">
              <button
                type="button"
                className={!customOpen && dueDate === currentPeriodDue ? 'active' : ''}
                onClick={() => {
                  setDueDate(currentPeriodDue);
                  setCustomOpen(false);
                }}
              >
                {currentLabel}
                <span className="type-caption">{formatShortDate(currentPeriodDue)}</span>
              </button>
              <button
                type="button"
                className={!customOpen && dueDate === nextPeriodDue ? 'active' : ''}
                onClick={() => {
                  setDueDate(nextPeriodDue);
                  setCustomOpen(false);
                }}
              >
                {nextLabel}
                <span className="type-caption">{formatShortDate(nextPeriodDue)}</span>
              </button>
              <button
                type="button"
                className={customOpen ? 'active' : ''}
                onClick={() => setCustomOpen(true)}
              >
                Pick date
                <span className="type-caption">
                  {customOpen ? formatShortDate(dueDate) : 'custom'}
                </span>
              </button>
            </div>
            {customOpen && (
              <input
                type="date"
                className="schedule-date-input"
                value={dueDate}
                min={todayLocalISO()}
                onChange={(e) => {
                  if (e.target.value) setDueDate(e.target.value);
                }}
                aria-label="Scheduled due date"
              />
            )}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {task ? 'Save' : 'Add Task'}
          </button>
        </div>
      </form>
    </div>
  );
}
