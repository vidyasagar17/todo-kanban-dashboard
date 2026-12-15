import { addDays, toLocalISO } from './dates.js';

// How much daily history is loaded for streaks, the calendar and the charts.
export const STREAK_DAYS = 90;
export const MILESTONES = [3, 7, 14, 30, 60, 90];
// A day extends the streak once this share of its daily tasks is completed.
export const STREAK_MIN_PCT = 20;

// Past days stay editable for this many days, so a few days away from the
// app can still be filled in: tick off tasks, or add the ones that were done.
export const GRACE_DAYS = 3;

// The editable past days on `todayISO`, newest first.
export function editableDays(todayISO) {
  const today = new Date(`${todayISO}T00:00:00`);
  return Array.from({ length: GRACE_DAYS }, (_, i) => toLocalISO(addDays(today, -(i + 1))));
}

// Can `date`'s record still be updated on `todayISO`? Only past days inside the grace window.
export function canEditDay(date, todayISO) {
  const oldest = toLocalISO(addDays(new Date(`${todayISO}T00:00:00`), -GRACE_DAYS));
  return date < todayISO && date >= oldest;
}

// Last week stays editable until this many days into the new week (Mon–Wed).
export const WEEK_GRACE_DAYS = 3;

// Can the week that ended on `weekEnd` still be updated on `todayISO`?
export function canEditWeek(weekEnd, todayISO) {
  const last = toLocalISO(addDays(new Date(`${weekEnd}T00:00:00`), WEEK_GRACE_DAYS));
  return weekEnd < todayISO && todayISO <= last;
}

// A day counts toward the streak when it has tasks and enough are done.
export function countsForStreak(day) {
  return Boolean(day?.total) && day.completed * 100 >= STREAK_MIN_PCT * day.total;
}

// perfect = every task done · partial = counts toward the streak · missed =
// has tasks but too few done to count · none = nothing recorded.
export function dayStatus(day) {
  if (!day || !day.total) return 'none';
  if (day.completed === day.total) return 'perfect';
  return countsForStreak(day) ? 'partial' : 'missed';
}

// How many more tasks must be completed for `day` to count (0 if it already does).
export function tasksNeeded(day) {
  if (!day?.total) return 0;
  return Math.max(0, Math.ceil((STREAK_MIN_PCT * day.total) / 100) - day.completed);
}

// `liveToday` ({ total, completed }) overrides today's saved snapshot, which
// can lag behind the board by a moment.
function counter(days, uid, todayISO, liveToday) {
  const byDate = new Map();
  for (const d of days) if (d.uid === uid) byDate.set(d.date, d);
  return (date) => countsForStreak(date === todayISO && liveToday ? liveToday : byDate.get(date));
}

// Today never breaks a streak: it only extends it once enough is done.
export function computeStreaks(days, uid, todayISO, liveToday) {
  const counts = counter(days, uid, todayISO, liveToday);
  const today = new Date(`${todayISO}T00:00:00`);
  const dateAt = (back) => toLocalISO(addDays(today, -back));

  const todayDone = counts(todayISO);
  let current = 0;
  for (let back = todayDone ? 0 : 1; back < STREAK_DAYS && counts(dateAt(back)); back++) {
    current++;
  }

  let best = 0;
  let run = 0;
  for (let back = STREAK_DAYS - 1; back >= 0; back--) {
    run = counts(dateAt(back)) ? run + 1 : 0;
    best = Math.max(best, run);
  }

  return {
    current,
    best,
    todayDone,
    atRisk: !todayDone && current > 0,
    needed: liveToday ? tasksNeeded(liveToday) : 0,
  };
}

// Streak length at the end of each of the last `span` days, oldest first.
export function streakSeries(days, uid, todayISO, span = STREAK_DAYS) {
  const counts = counter(days, uid, todayISO, null);
  const today = new Date(`${todayISO}T00:00:00`);
  const out = [];
  let run = 0;
  for (let back = STREAK_DAYS - 1; back >= 0; back--) {
    const date = toLocalISO(addDays(today, -back));
    run = counts(date) ? run + 1 : 0;
    out.push({ date, streak: run });
  }
  return out.slice(-span);
}

export function nextMilestone(n) {
  return MILESTONES.find((m) => m > n) ?? null;
}
