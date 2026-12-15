import { useState } from 'react';
import ChartCard from './ChartCard.jsx';
import LineChart from './LineChart.jsx';
import { dayMap, lastDates, niceMax } from './chartUtils.js';

const ADDED = 'var(--amber)';
const DONE = 'var(--green)';

// Tasks created vs tasks completed per day, or running totals of both.
// "Added" is only recorded from the day this shipped, so older days are gaps.
export default function AddedCompletedChart({ days, uid, span }) {
  const [cumulative, setCumulative] = useState(false);
  const dates = lastDates(span);
  const byDate = dayMap(days, uid);

  const added = dates.map((d) => byDate.get(d)?.added ?? null);
  const done = dates.map((d) => (byDate.get(d)?.total ? byDate.get(d).completed : null));
  const first = added.findIndex((v) => v != null);
  const tracked = first !== -1;

  let addedVals = added;
  let doneVals = done;
  if (cumulative) {
    let a = 0;
    let c = 0;
    addedVals = [];
    doneVals = [];
    dates.forEach((_, i) => {
      if (!tracked || i < first) {
        addedVals.push(null);
        doneVals.push(null);
        return;
      }
      a += added[i] ?? 0;
      c += done[i] ?? 0;
      addedVals.push(a);
      doneVals.push(c);
    });
  }

  const toggle = (
    <div className="seg-toggle" role="group" aria-label="Chart mode">
      {[
        [false, 'Per day'],
        [true, 'Cumulative'],
      ].map(([val, text]) => (
        <button
          key={text}
          type="button"
          className={cumulative === val ? 'active' : ''}
          aria-pressed={cumulative === val}
          onClick={() => setCumulative(val)}
        >
          {text}
        </button>
      ))}
    </div>
  );

  return (
    <ChartCard
      title="Tasks added vs completed"
      legend={[
        { name: 'Added', color: ADDED },
        { name: 'Completed', color: DONE },
      ]}
      actions={toggle}
    >
      <LineChart
        dates={dates}
        yMax={niceMax([...addedVals, ...doneVals])}
        label={`Tasks added and completed over the last ${span} days`}
        series={[
          { id: 'added', name: 'Added', color: ADDED, values: addedVals },
          { id: 'done', name: 'Completed', color: DONE, values: doneVals },
        ]}
      />
      {!tracked && (
        <p className="chart-note">
          🌱 Collecting data — “added” counts are recorded from today onward.
        </p>
      )}
    </ChartCard>
  );
}
