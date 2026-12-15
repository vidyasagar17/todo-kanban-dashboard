// Unfinished tasks from a period that just ended (yesterday, last week),
// each with a button to tick it off. Missed tasks never come back to the
// current board; this only fixes the record.
//   record: { items, total, completed }  ·  id: key passed back to onComplete
export default function CatchUp({ title, hint, record, id, onComplete }) {
  if (!record?.items?.length) return null;
  const open = record.items.map((t, index) => ({ ...t, index })).filter((t) => t.status !== 'completed');
  if (!open.length) return null;

  return (
    <section className="catchup" aria-label={title}>
      <div className="catchup-head">
        <h2>{title}</h2>
        <span className="catchup-summary">
          {record.completed} of {record.total} done
        </span>
      </div>
      <p className="catchup-hint">{hint}</p>
      <ul className="catchup-list">
        {open.map((t) => (
          <li key={t.index}>
            <div className="catchup-task">
              <span className="catchup-title">{t.title}</span>
              {t.notes && <span className="catchup-note">{t.notes}</span>}
            </div>
            <span className="catchup-pct">{t.progress}%</span>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onComplete(id, t.index)}
              aria-label={`Mark “${t.title}” done`}
            >
              ✓ Mark done
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
