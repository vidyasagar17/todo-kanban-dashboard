import { addDays, formatShortDate, toLocalISO, todayLocalISO } from '../dates.js';

const W = 1100;
const H = 240;
const PAD = { l: 36, r: 14, t: 14, b: 28 };
export const SERIES_COLORS = ['var(--accent)', 'var(--green)', 'var(--amber)'];

// Daily completion % for the last `span` days, one line per person.
// Days with nothing recorded leave a gap rather than a misleading zero.
// Today is left out until it's over: a half-finished day isn't a result yet.
export default function TrendChart({ members, days, span = 30 }) {
  const today = new Date(`${todayLocalISO()}T00:00:00`);
  const todayISO = todayLocalISO();
  const dates = Array.from({ length: span }, (_, i) => toLocalISO(addDays(today, i - (span - 1))));
  const x = (i) => PAD.l + (i / (span - 1)) * (W - PAD.l - PAD.r);
  const y = (pct) => PAD.t + (1 - pct / 100) * (H - PAD.t - PAD.b);

  const series = members.map((m, idx) => {
    const byDate = new Map(days.filter((d) => d.uid === m.uid).map((d) => [d.date, d]));
    const points = dates.map((date, i) => {
      const d = byDate.get(date);
      return d?.total && date < todayISO ? { i, date, pct: d.pct } : null;
    });
    const segments = [];
    let run = [];
    for (const p of points) {
      if (p) run.push(p);
      else if (run.length) {
        segments.push(run);
        run = [];
      }
    }
    if (run.length) segments.push(run);
    return { m, color: SERIES_COLORS[idx % SERIES_COLORS.length], segments };
  });

  const ticks = [0, 25, 50, 75, 100];
  const labelIdx = [0, Math.floor((span - 1) / 2), span - 1];

  return (
    <div className="chart-card">
      <div className="chart-head">
        <h3>Completion trend</h3>
        <div className="chart-legend">
          {series.map(({ m, color }) => (
            <span key={m.uid}>
              <i style={{ background: color }} />
              {m.name}
            </span>
          ))}
        </div>
      </div>
      <svg
        className="trend-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Daily completion percentage over the last ${span} days`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">
              {t}%
            </text>
          </g>
        ))}
        {labelIdx.map((i) => (
          <text
            key={i}
            className="axis-label"
            x={x(i)}
            y={H - 8}
            textAnchor={i === 0 ? 'start' : i === span - 1 ? 'end' : 'middle'}
          >
            {formatShortDate(dates[i])}
          </text>
        ))}
        {series.map(({ m, color, segments }) =>
          segments.map((seg, k) => (
            <g key={`${m.uid}-${k}`} style={{ color }}>
              {seg.length > 1 && (
                <polyline
                  className="trend-line"
                  points={seg.map((p) => `${x(p.i)},${y(p.pct)}`).join(' ')}
                />
              )}
              {seg.map((p) => (
                <circle key={p.date} className="trend-dot" cx={x(p.i)} cy={y(p.pct)} r="3.5">
                  <title>
                    {m.name} · {formatShortDate(p.date)} · {p.pct}%
                  </title>
                </circle>
              ))}
            </g>
          ))
        )}
      </svg>
    </div>
  );
}
