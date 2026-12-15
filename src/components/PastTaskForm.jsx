import { useState } from 'react';

// Add a task to a recent day. Tasks are usually ones already done, so
// "Already done" starts ticked. On a day with no record, my routine tasks
// can be dropped in with one tap.
export default function PastTaskForm({ date, empty, routineCount, onAdd, onAddRoutines }) {
  const [title, setTitle] = useState('');
  const [done, setDone] = useState(true);

  return (
    <div className="past-form">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onAdd(date, [{ title, done }]);
          setTitle('');
        }}
      >
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task for this day…"
          aria-label="Task title"
        />
        <label className="past-form-done">
          <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
          Already done
        </label>
        <button type="submit" className="btn-ghost btn-sm" disabled={!title.trim()}>
          Add
        </button>
      </form>
      {empty && routineCount > 0 && (
        <button type="button" className="btn-ghost btn-sm past-form-routines" onClick={() => onAddRoutines(date)}>
          + Add my {routineCount} routine task{routineCount === 1 ? '' : 's'}
        </button>
      )}
    </div>
  );
}
