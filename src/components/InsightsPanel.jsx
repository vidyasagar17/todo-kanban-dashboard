import { useState } from 'react';
import { dayStatus, nextMilestone, streakSeries } from '../streaks.js';
import { todayLocalISO } from '../dates.js';
import StreakHero from './StreakHero.jsx';
import ChartCard from './ChartCard.jsx';
import BarChart from './BarChart.jsx';
import TrendChart from './TrendChart.jsx';
import AddedCompletedChart from './AddedCompletedChart.jsx';
import MissedCalendar from './MissedCalendar.jsx';
import Heatmap from './Heatmap.jsx';
import BreakdownChart from './BreakdownChart.jsx';
import HeadToHead from './HeadToHead.jsx';
import WeeklyHistory from './WeeklyHistory.jsx';
import { dayMap, breakdown, lastDates, niceMax } from './chartUtils.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RANGES = [7, 30, 90];
const PRIORITIES = [
  { key: 'high', label: 'High' },
  { key: 'medium', label: 'Medium' },
  { key: 'low', label: 'Low' },
];
const TYPES = [
  { key: 'routine', label: 'Routine' },
  { key: 'oneoff', label: 'One-off' },
];

// Collapsible group of charts.
function Section({ title, hint, children }) {
  return (
    <details className="insight-section" open>
      <summary>
        <h2>{title}</h2>
        <span className="section-hint">{hint}</span>
      </summary>
      <div className="insight-section-body">{children}</div>
    </details>
  );
}

function WeekdayBars({ days, uid, span }) {
  const todayISO = todayLocalISO();
  const since = lastDates(span)[0];
  const sums = WEEKDAYS.map(() => ({ total: 0, n: 0 }));
  for (const d of days) {
    // today isn't over yet, so it isn't a result
    if (d.uid !== uid || !d.total || d.date >= todayISO || d.date < since) continue;
    const dow = (new Date(`${d.date}T00:00:00`).getDay() + 6) % 7;
    sums[dow].total += d.pct;
    sums[dow].n += 1;
  }
  const avgs = sums.map((s) => (s.n ? Math.round(s.total / s.n) : null));
  const best = Math.max(...avgs.map((a) => a ?? -1));

  return (
    <ChartCard title="Average by weekday">
      <div className="weekday-bars">
        {WEEKDAYS.map((w, i) => (
          <div key={w} className="weekday-col" title={avgs[i] == null ? `${w}: no data` : `${w}: ${avgs[i]}%`}>
            <span className="weekday-value">{avgs[i] == null ? '–' : `${avgs[i]}%`}</span>
            <div className="weekday-track">
              <div
                className={`weekday-fill ${avgs[i] === best && best > 0 ? 'is-best' : ''}`}
                style={{ height: `${avgs[i] ?? 0}%` }}
              />
            </div>
            <span className="weekday-name">{w}</span>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}

export default function InsightsPanel({
  members,
  shown,
  days,
  onProgress,
  onWeekProgress,
  onAddPast,
  onAddPastRoutines,
  routineCount,
}) {
  const [span, setSpan] = useState(30);
  const { streak } = shown;
  const todayISO = todayLocalISO();
  const dates = lastDates(span);
  const byDate = dayMap(days, shown.uid);

  const finished = dates.filter((d) => d < todayISO && byDate.get(d)?.total);
  const avg = finished.length
    ? Math.round(finished.reduce((s, d) => s + byDate.get(d).pct, 0) / finished.length)
    : 0;
  const perfectDays = dates.filter((d) => dayStatus(byDate.get(d)) === 'perfect').length;
  const tasksDone = dates.reduce((s, d) => s + (byDate.get(d)?.completed ?? 0), 0);
  const nextBest = nextMilestone(streak.best);

  const completedVals = dates.map((d) => (byDate.get(d)?.total ? byDate.get(d).completed : null));
  const streakVals = streakSeries(days, shown.uid, todayISO, span).map((p) => p.streak);

  const priority = breakdown(days, shown.uid, span, (i) => i.priority ?? null, PRIORITIES);
  const type = breakdown(
    days,
    shown.uid,
    span,
    (i) => (i.routine === undefined ? null : i.routine ? 'routine' : 'oneoff'),
    TYPES
  );

  return (
    <section className="insights">
      <div className="insight-top">
      <StreakHero streak={streak} />

      <div className="insight-tiles">
        <div className="insight-tile">
          <span className="tile-label">Best streak</span>
          <strong className="tile-value">{streak.best} <small>days</small></strong>
          <span className="tile-sub">
            {nextBest ? `${nextBest - streak.best} to the ${nextBest}-day badge` : 'Every badge earned'}
          </span>
        </div>
        <div className="insight-tile">
          <span className="tile-label">{span}-day average</span>
          <strong className="tile-value">{avg}<small>%</small></strong>
          <span className="tile-sub">{perfectDays} perfect days</span>
        </div>
        <div className="insight-tile">
          <span className="tile-label">Tasks completed</span>
          <strong className="tile-value">{tasksDone}</strong>
          <span className="tile-sub">daily tasks, last {span} days</span>
        </div>
      </div>
      </div>

      <div className="insights-toolbar">
        <p className="insights-for">
          Showing <strong>{shown.name}</strong>
        </p>
        <div className="seg-toggle" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={span === r ? 'active' : ''}
              aria-pressed={span === r}
              onClick={() => setSpan(r)}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <Section title="Progress" hint="How your days are going">
      <div className="span-7"><TrendChart members={members} days={days} span={span} /></div>
      <div className="span-5"><AddedCompletedChart days={days} uid={shown.uid} span={span} /></div>
      </Section>

      <Section title="Habits" hint="Consistency and streaks">
        <div className="span-6"><ChartCard title="Tasks completed per day">
          <BarChart
            dates={dates}
            values={completedVals}
            yMax={niceMax(completedVals)}
            color="var(--green)"
            noun="completed"
            label={`Tasks completed per day over the last ${span} days`}
          />
        </ChartCard></div>
        <div className="span-6"><ChartCard title="Streak history">
          <BarChart
            dates={dates}
            values={streakVals}
            yMax={niceMax(streakVals)}
            color="var(--amber)"
            noun="day streak"
            label={`Streak length over the last ${span} days`}
          />
        </ChartCard></div>

        <div className="span-7"><MissedCalendar
          days={days}
          uid={shown.uid}
          name={shown.name}
          onProgress={onProgress}
          onAddPast={onAddPast}
          onAddPastRoutines={onAddPastRoutines}
          routineCount={routineCount}
        /></div>
        <div className="span-5"><Heatmap days={days} uid={shown.uid} /></div>
        <div className="span-12"><WeeklyHistory weeks={shown.pastWeeks ?? []} name={shown.name} onProgress={onWeekProgress} /></div>
      </Section>

      <Section title="Breakdown" hint="What gets done, and who’s ahead">
        <div className="span-4"><BreakdownChart title="Completion by priority" groups={priority.groups} tracked={priority.tracked} /></div>
        <div className="span-4"><BreakdownChart title="Routine vs one-off" groups={type.groups} tracked={type.tracked} /></div>
        <div className="span-4"><WeekdayBars days={days} uid={shown.uid} span={span} /></div>
        {members.length > 1 && <div className="span-12"><HeadToHead members={members} days={days} /></div>}
      </Section>
    </section>
  );
}
