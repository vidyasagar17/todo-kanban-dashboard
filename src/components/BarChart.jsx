import { formatShortDate } from '../dates.js';
import ChartTooltip from './ChartTooltip.jsx';
import { useChartHover, useMeasuredWidth } from './chartUtils.js';

const H = 220;
const PAD = { l: 40, r: 14, t: 14, b: 28 };

// One-series bar chart. `values[i]` lines up with `dates[i]`; null draws no bar.
export default function BarChart({ dates, values, yMax, color, unit = '', label, noun = '' }) {
  const [wrapRef, W] = useMeasuredWidth();
  const n = dates.length;
  const slot = (W - PAD.l - PAD.r) / n;
  const bw = Math.min(slot * 0.7, 34);
  const y = (v) => PAD.t + (1 - v / yMax) * (H - PAD.t - PAD.b);
  const ticks = [0, 1, 2, 3, 4].map((k) => (yMax / 4) * k);
  const labelIdx = n <= 8 ? dates.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];

  const { idx, handlers } = useChartHover(W, (px) =>
    Math.max(0, Math.min(n - 1, Math.floor((px - PAD.l) / slot)))
  );

  return (
    <div className="chart-wrap" ref={wrapRef} {...handlers}>
      <svg className="trend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
            <text className="axis-label" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">
              {t}
              {unit}
            </text>
          </g>
        ))}
        {labelIdx.map((i) => (
          <text
            key={i}
            className="axis-label"
            x={PAD.l + slot * (i + 0.5)}
            y={H - 8}
            textAnchor={n <= 8 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
          >
            {formatShortDate(dates[i])}
          </text>
        ))}
        {values.map((v, i) =>
          v == null ? null : (
            <rect
              key={dates[i]}
              className={`bar-rect ${i === idx ? 'is-hover' : ''}`}
              style={{ fill: color }}
              x={PAD.l + slot * (i + 0.5) - bw / 2}
              y={v > 0 ? y(v) : y(0) - 1.5}
              width={bw}
              height={v > 0 ? y(0) - y(v) : 1.5}
              rx="3"
            />
          )
        )}
      </svg>
      {idx != null && (
        <ChartTooltip
          leftPct={((PAD.l + slot * (idx + 0.5)) / W) * 100}
          title={formatShortDate(dates[idx])}
          rows={[
            {
              name: noun || 'Value',
              color,
              value: values[idx] == null ? '–' : `${values[idx]}${unit}`,
            },
          ]}
        />
      )}
    </div>
  );
}
