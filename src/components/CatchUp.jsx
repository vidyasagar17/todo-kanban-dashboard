import PastProgress from './PastProgress.jsx';

// Unfinished tasks from a period that just ended (yesterday, last week),
// each with a progress slider (100% completes it). Missed tasks never come back to the
// current board; this only fixes the record.
//   record: { items, total, completed }  ·  id: key passed back to onProgress
export default function CatchUp({ title, hint, record, id, onProgress }) {
  if (!record?.items?.length) return null;
  const open = record.items.map((t, index) => ({ ...t, index })).filter((t) => t.status !== 'completed');
  if (!open.length) return null;

  return (
    <section className="tile catchup" aria-label={title}>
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
            <PastProgress title={t.title} progress={t.progress} onSet={(p) => onProgress(id, t.index, p)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
