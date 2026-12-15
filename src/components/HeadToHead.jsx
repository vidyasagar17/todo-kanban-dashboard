import ChartCard from './ChartCard.jsx';
import { SERIES_COLORS } from './chartUtils.js';
import { addDays, toLocalISO, todayLocalISO } from '../dates.js';

// Tasks completed this week and over the last 30 days, side by side.
export default function HeadToHead({ members, days }) {
  const today = new Date(`${todayLocalISO()}T00:00:00`);
  const weekStart = toLocalISO(addDays(today, -((today.getDay() + 6) % 7)));
  const monthStart = toLocalISO(addDays(today, -29));
  const sum = (uid, from) =>
    days.filter((d) => d.uid === uid && d.date >= from).reduce((s, d) => s + (d.completed ?? 0), 0);

  const groups = [
    { title: 'This week', counts: members.map((m) => sum(m.uid, weekStart)) },
    { title: 'Last 30 days', counts: members.map((m) => sum(m.uid, monthStart)) },
  ];

  return (
    <ChartCard
      title="Head to head"
      legend={members.map((m, i) => ({ name: m.name, color: SERIES_COLORS[i % SERIES_COLORS.length] }))}
    >
      {groups.map(({ title, counts }) => {
        const top = Math.max(1, ...counts);
        return (
          <div key={title} className="h2h-group">
            <p className="h2h-title">{title}</p>
            {members.map((m, i) => (
              <div key={m.uid} className="h2h-row" title={`${m.name}: ${counts[i]} tasks completed`}>
                <span className="h2h-name">{m.name}</span>
                <div className="bar">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(counts[i] / top) * 100}%`,
                      background: SERIES_COLORS[i % SERIES_COLORS.length],
                    }}
                  />
                </div>
                <strong>{counts[i]}</strong>
              </div>
            ))}
          </div>
        );
      })}
    </ChartCard>
  );
}
