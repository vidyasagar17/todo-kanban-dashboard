import { addDays, toLocalISO, todayLocalISO } from '../dates.js';

export const SERIES_COLORS = ['var(--accent)', 'var(--green)', 'var(--amber)'];

// The last `span` dates ending today, oldest first.
export function lastDates(span) {
  const today = new Date(`${todayLocalISO()}T00:00:00`);
  return Array.from({ length: span }, (_, i) => toLocalISO(addDays(today, i - (span - 1))));
}

export function dayMap(days, uid) {
  return new Map(days.filter((d) => d.uid === uid).map((d) => [d.date, d]));
}

// Smallest multiple of 4 that fits every value, so 4 axis steps stay whole numbers.
export function niceMax(values, min = 4) {
  const top = Math.max(min, ...values.filter((v) => v != null));
  return Math.ceil(top / 4) * 4;
}

// Done / total per group over the last `span` finished days (today is still
// in progress, so it's left out). `keyOf(item)` returns a group key, or null
// when the item predates the field being recorded.
export function breakdown(days, uid, span, keyOf, groups) {
  const todayISO = todayLocalISO();
  const since = lastDates(span)[0];
  const acc = Object.fromEntries(groups.map((g) => [g.key, { label: g.label, done: 0, total: 0 }]));
  let tracked = false;
  for (const d of days) {
    if (d.uid !== uid || d.date < since || d.date >= todayISO) continue;
    for (const item of d.items ?? []) {
      const bucket = acc[keyOf(item)];
      if (!bucket) continue;
      tracked = true;
      bucket.total += 1;
      if (item.status === 'completed') bucket.done += 1;
    }
  }
  return { groups: Object.values(acc), tracked };
}
