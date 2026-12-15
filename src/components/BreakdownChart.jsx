import ChartCard from './ChartCard.jsx';

// Horizontal bars: how many of each group's tasks were completed.
export default function BreakdownChart({ title, groups, tracked, note }) {
  return (
    <ChartCard title={title}>
      {!tracked ? (
        <p className="chart-note">🌱 Collecting data — recorded from today onward.</p>
      ) : (
        <ul className="breakdown">
          {groups.map(({ label, done, total }) => {
            const pct = total ? Math.round((done / total) * 100) : 0;
            return (
              <li key={label} title={`${label}: ${done} of ${total} completed`}>
                <div className="breakdown-label">
                  <span>{label}</span>
                  <span>
                    {total ? `${done}/${total} · ${pct}%` : '–'}
                  </span>
                </div>
                <div className="bar">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {note && <p className="chart-note">{note}</p>}
    </ChartCard>
  );
}
