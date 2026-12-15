import { useEffect, useMemo } from 'react';

const COLORS = ['#7c9aff', '#4ade80', '#fbbf24', '#f87171', '#c084fc', '#34d399'];

// A one-shot confetti burst plus a toast. Remove it by letting `onDone` clear
// the state that renders it.
export default function Celebration({ text, onDone }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        id: i,
        style: {
          '--dx': `${Math.round((Math.random() - 0.5) * 760)}px`,
          '--dy': `${Math.round(240 + Math.random() * 380)}px`,
          '--rot': `${Math.round(Math.random() * 720 - 360)}deg`,
          '--delay': `${Math.round(Math.random() * 180)}ms`,
          background: COLORS[i % COLORS.length],
        },
      })),
    []
  );

  useEffect(() => {
    const id = setTimeout(onDone, 3800);
    return () => clearTimeout(id);
  }, [onDone]);

  return (
    <div className="celebration" aria-live="polite">
      <div className="confetti" aria-hidden="true">
        {pieces.map((p) => (
          <span key={p.id} style={p.style} />
        ))}
      </div>
      <p className="celebration-toast">{text}</p>
    </div>
  );
}
