import { useId } from 'react';
import { formatShortDate } from '../dates.js';
import ChartTooltip from './ChartTooltip.jsx';
import { useChartHover, useMeasuredWidth } from './chartUtils.js';

const H = 240;
const PAD = { l: 40, r: 14, t: 14, b: 28 };

// Multi-line chart with soft area fills. `values[i]` lines up with `dates[i]`;
// null leaves a gap. Dots appear on the latest point and under the pointer.
export default function LineChart({ dates, series, yMax, unit = '', label }) {
  const uid = useId().replace(/:/g, '');
  const [wrapRef, W] = useMeasuredWidth();
  const n = dates.length;
  const x = (i) => PAD.l + (n > 1 ? i / (n - 1) : 0.5) * (W - PAD.l - PAD.r);
  const y = (v) => PAD.t + (1 - v / yMax) * (H - PAD.t - PAD.b);
  const ticks = [0, 1, 2, 3, 4].map((k) => (yMax / 4) * k);
  const labelIdx = n <= 8 ? dates.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];

  const { idx, handlers } = useChartHover(W, (px) =>
    n > 1
      ? Math.max(0, Math.min(n - 1, Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1))))
      : 0
  );

  return (
    <div className="chart-wrap" ref={wrapRef} {...handlers}>
      <svg className="trend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <defs>
          {series.map(({ id, color }) => (
            <linearGradient key={id} id={`${uid}-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: color, stopOpacity: 0.16 }} />
              <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
            </linearGradient>
          ))}
        </defs>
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
            x={x(i)}
            y={H - 8}
            textAnchor={n <= 8 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
          >
            {formatShortDate(dates[i])}
          </text>
        ))}

        {idx != null && <line className="hover-line" x1={x(idx)} x2={x(idx)} y1={PAD.t} y2={H - PAD.b} />}

        {series.map(({ id, color, values }) => {
          const segments = [];
          let run = [];
          values.forEach((v, i) => {
            if (v != null) run.push({ i, v });
            else if (run.length) {
              segments.push(run);
              run = [];
            }
          });
          if (run.length) segments.push(run);
          const lastI = values.reduce((acc, v, i) => (v != null ? i : acc), -1);
          return (
            <g key={id} style={{ color }}>
              {segments.map((seg, k) => {
                const pts = seg.map((p) => `${x(p.i)},${y(p.v)}`);
                return (
                  <g key={k}>
                    {seg.length > 1 && (
                      <>
                        <path
                          className="trend-area"
                          fill={`url(#${uid}-${id})`}
                          d={`M${pts.join(' L')} L${x(seg[seg.length - 1].i)},${y(0)} L${x(seg[0].i)},${y(0)} Z`}
                        />
                        <polyline className="trend-line" pathLength="1" points={pts.join(' ')} />
                      </>
                    )}
                    {seg.length === 1 && (
                      <circle className="trend-dot" cx={x(seg[0].i)} cy={y(seg[0].v)} r="4" />
                    )}
                  </g>
                );
              })}
              {lastI >= 0 && lastI !== idx && (
                <circle className="trend-dot" cx={x(lastI)} cy={y(values[lastI])} r="4.5" />
              )}
              {idx != null && values[idx] != null && (
                <circle className="trend-dot is-hover" cx={x(idx)} cy={y(values[idx])} r="5.5" />
              )}
            </g>
          );
        })}
      </svg>
      {idx != null && (
        <ChartTooltip
          leftPct={(x(idx) / W) * 100}
          title={formatShortDate(dates[idx])}
          rows={series.map(({ id, name, color, values }) => ({
            name: name ?? id,
            color,
            value: values[idx] == null ? '–' : `${values[idx]}${unit}`,
          }))}
        />
      )}
    </div>
  );
}
