import ChartCard from './ChartCard.jsx';
import LineChart from './LineChart.jsx';
import { SERIES_COLORS, dayMap, lastDates } from './chartUtils.js';
import { todayLocalISO } from '../dates.js';

// Daily completion % per person. Days with nothing recorded leave a gap
// rather than a misleading zero. Today is left out until it's over: a
// half-finished day isn't a result yet.
export default function TrendChart({ members, days, span = 30 }) {
  const dates = lastDates(span);
  const todayISO = todayLocalISO();
  const series = members.map((m, idx) => {
    const byDate = dayMap(days, m.uid);
    return {
      id: m.uid,
      name: m.name,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
      values: dates.map((date) => {
        const d = byDate.get(date);
        return d?.total && date < todayISO ? d.pct : null;
      }),
    };
  });
  return (
    <ChartCard title="Completion trend" legend={series.map(({ name, color }) => ({ name, color }))}>
      <LineChart
        dates={dates}
        series={series}
        yMax={100}
        unit="%"
        label={`Daily completion percentage over the last ${span} days`}
      />
    </ChartCard>
  );
}
