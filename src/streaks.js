import { addDays, toLocalISO } from './dates.js';

// How much daily history is loaded for streaks, the calendar and the charts.
export const STREAK_DAYS = 90;
export const MILESTONES = [3, 7, 14, 30, 60, 90];

// perfect = every task done · partial = some done · missed = tasks but none
// done · none = nothing recorded. A streak day is a perfect day.
export function dayStatus(day) {
  if (!day || !day.total) return 'none';
  if (day.completed === day.total) return 'perfect';
  return day.completed > 0 ? 'partial' : 'missed';
}

// `liveToday` ({ total, completed }) overrides today's saved snapshot, which
// can lag behind the board by a moment. Today never breaks a streak: it
// only extends it once finished.
export function computeStreaks(days, uid, todayISO, liveToday) {
  const byDate = new Map();
  for (const d of days) if (d.uid === uid) byDate.set(d.date, d);
  const perfect = (date) =>
    dayStatus(date === todayISO && liveToday ? liveToday : byDate.get(date)) === 'perfect';

  const today = new Date(`${todayISO}T00:00:00`);
  const dateAt = (back) => toLocalISO(addDays(today, -back));

  const todayDone = perfect(todayISO);
  let current = 0;
  for (let back = todayDone ? 0 : 1; back < STREAK_DAYS && perfect(dateAt(back)); back++) {
    current++;
  }

  let best = 0;
  let run = 0;
  for (let back = STREAK_DAYS - 1; back >= 0; back--) {
    run = perfect(dateAt(back)) ? run + 1 : 0;
    best = Math.max(best, run);
  }

  return { current, best, todayDone, atRisk: !todayDone && current > 0 };
}

export function nextMilestone(n) {
  return MILESTONES.find((m) => m > n) ?? null;
}
