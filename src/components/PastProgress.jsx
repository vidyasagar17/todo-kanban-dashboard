import { useEffect, useState } from 'react';

// Progress control for a task on a past day or week: a slider (saved when
// released, not on every tick) plus a one-tap "Done". Reaching 100% completes it.
export default function PastProgress({ title, progress, onSet }) {
  const [value, setValue] = useState(progress);
  useEffect(() => setValue(progress), [progress]);

  const commit = () => {
    if (value !== progress) onSet(value);
  };

  return (
    <div className="past-progress">
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        aria-label={`Progress for ${title}`}
        style={{ '--fill': `${value}%` }}
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <span className="past-progress-value">{value}%</span>
      <button
        type="button"
        className="btn-ghost btn-sm calendar-complete"
        onClick={() => onSet(100)}
        aria-label={`Mark “${title}” done`}
      >
        ✓ Done
      </button>
    </div>
  );
}
