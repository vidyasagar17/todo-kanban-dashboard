// Floating readout for a hovered chart position. `leftPct` is the x position
// as a share of the chart width; it flips to the left side near the right edge.
export default function ChartTooltip({ leftPct, title, rows }) {
  return (
    <div
      className={`chart-tooltip ${leftPct > 60 ? 'is-flip' : ''}`}
      style={{ left: `${leftPct}%` }}
      role="status"
    >
      <strong>{title}</strong>
      {rows.map((r) => (
        <span key={r.name} className="tt-row">
          <i style={{ background: r.color }} />
          {r.name}
          <b>{r.value}</b>
        </span>
      ))}
    </div>
  );
}
