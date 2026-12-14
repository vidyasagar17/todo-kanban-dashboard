import { MILESTONES, dayStatus, nextMilestone } from '../streaks.js';
import StreakBadge from './StreakBadge.jsx';
import TrendChart from './TrendChart.jsx';
import MissedCalendar from './MissedCalendar.jsx';
import { addDays, toLocalISO, todayLocalISO } from '../dates.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function WeekdayBars({ days, uid }) {
  const todayISO = todayLocalISO();
  const sums = WEEKDAYS.map(() => ({ total: 0, n: 0 }));
  for (const d of days) {
    if (d.uid !== uid || !d.total || d.date >= todayISO) continue; // today isn't over yet
    const dow = (new Date(`${d.date}T00:00:00`).getDay() + 6) % 7;
    sums[dow].total += d.pct;
    sums[dow].n += 1;
  }
  const avgs = sums.map((s) => (s.n ? Math.round(s.total / s.n) : null));
  const best = Math.max(...avgs.map((a) => a ?? -1));

  return (
    <div className="chart-card">
      <div className="chart-head">
        <h3>Average by weekday</h3>
      </div>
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
    </div>
  );
}

export default function InsightsPanel({ members, shown, days }) {
  const { streak } = shown;
  const since = toLocalISO(addDays(new Date(`${todayLocalISO()}T00:00:00`), -29));
  const mine = days.filter((d) => d.uid === shown.uid);
  const recent = mine.filter((d) => d.date >= since && d.date < todayLocalISO() && d.total > 0);
  const avg30 = recent.length
    ? Math.round(recent.reduce((s, d) => s + d.pct, 0) / recent.length)
    : 0;
  const perfectDays = mine.filter((d) => dayStatus(d) === 'perfect').length;
  const tasksDone = mine.reduce((s, d) => s + (d.completed ?? 0), 0);
  const nextBest = nextMilestone(streak.best);

  return (
    <section className="insights">
      <div className="insight-tiles">
        <div className="insight-tile">
          <span className="tile-label">Current streak</span>
          <StreakBadge streak={streak} />
          <span className="tile-sub">
            {streak.todayDone
              ? 'Today is done 🎉'
              : streak.atRisk
                ? 'Finish today to keep it'
                : 'Finish all of today’s tasks to start one'}
          </span>
        </div>
        <div className="insight-tile">
          <span className="tile-label">Best streak</span>
          <strong className="tile-value">{streak.best} <small>days</small></strong>
          <span className="tile-sub">
            {nextBest ? `${nextBest - streak.best} to the ${nextBest}-day badge` : 'Every badge earned'}
          </span>
        </div>
        <div className="insight-tile">
          <span className="tile-label">30-day average</span>
          <strong className="tile-value">{avg30}<small>%</small></strong>
          <span className="tile-sub">{perfectDays} perfect days recorded</span>
        </div>
        <div className="insight-tile">
          <span className="tile-label">Tasks completed</span>
          <strong className="tile-value">{tasksDone}</strong>
          <span className="tile-sub">daily tasks, last 90 days</span>
        </div>
      </div>

      <div className="badge-row" aria-label="Streak badges">
        {MILESTONES.map((m) => (
          <span key={m} className={`milestone ${streak.best >= m ? 'is-earned' : ''}`}>
            <span aria-hidden="true">{streak.best >= m ? '🏅' : '🔒'}</span>
            {m}-day
          </span>
        ))}
      </div>

      <TrendChart members={members} days={days} />
      <div className="insight-split">
        <MissedCalendar days={days} uid={shown.uid} name={shown.name} />
        <WeekdayBars days={days} uid={shown.uid} />
      </div>
    </section>
  );
}
