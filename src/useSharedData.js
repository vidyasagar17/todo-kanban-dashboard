import { useEffect, useState } from 'react';
import {
  LEGACY_META_KEY,
  LEGACY_TASKS_KEY,
  applyRollover,
  currentTasksFor,
  normalizeTasks,
  readJSON,
  summarize,
  tasksUpTo,
} from './storage.js';
import { addDays, toLocalISO, todayLocalISO } from './dates.js';
import { STREAK_DAYS, canEditDay, canEditWeek, computeStreaks } from './streaks.js';

export const HISTORY_DAYS = 7;

// What a daily snapshot records. Used to skip writes when nothing changed.
const signature = (items) =>
  JSON.stringify(
    items.map((i) => [i.title, i.status, i.progress, i.notes ?? '', i.priority, i.routine])
  );

// `added` = daily tasks created on that date (for the added-vs-completed chart).
function dayRecord(uid, date, tasks) {
  const items = tasks.map(({ title, status, progress, notes, priority, routine, createdAt }) => ({
    title,
    status,
    progress,
    notes: notes ?? '',
    priority: priority ?? 'medium',
    routine: Boolean(routine),
    createdAt: createdAt ?? '',
  }));
  const added = items.filter((i) => i.createdAt && toLocalISO(new Date(i.createdAt)) === date).length;
  const { total, completed, pct } = summarize(tasks);
  return { uid, date, total, completed, pct, added, items };
}

// `item` with its progress changed; 100% completes it, 0% puts it back to to-do.
function withProgress(item, progress) {
  const status = progress >= 100 ? 'completed' : progress > 0 ? 'inprogress' : 'todo';
  return { ...item, progress, status };
}

// A history item for a day filled in afterwards.
function pastItem(title, done, from = {}) {
  return {
    title,
    status: done ? 'completed' : 'todo',
    progress: done ? 100 : 0,
    notes: from.notes ?? '',
    priority: from.priority ?? 'medium',
    routine: Boolean(from.routine),
    createdAt: '',
  };
}

export function useSharedData(store, user) {
  const [boards, setBoards] = useState(null);
  const [days, setDays] = useState(null);
  const [comments, setComments] = useState([]);
  const [error, setError] = useState(null);
  const [, setTick] = useState(0);

  // Re-render each minute so day/week boundaries are noticed while open.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const since = toLocalISO(addDays(new Date(), -(HISTORY_DAYS - 1)));
  const daysSince = toLocalISO(addDays(new Date(), -(STREAK_DAYS - 1)));
  const uid = user?.uid;

  useEffect(() => {
    setBoards(null);
    setDays(null);
    setComments([]);
    setError(null);
    if (!uid) return;
    const stops = [
      store.watchBoards(setBoards, setError),
      store.watchDays(daysSince, setDays, setError),
      store.watchComments(since, setComments, setError),
    ];
    return () => stops.forEach((stop) => stop());
  }, [store, uid, since, daysSince]);

  const mine = boards && uid ? boards[uid] : null;
  const rolled = mine ? applyRollover(normalizeTasks(mine.tasks), mine.meta) : null;

  function saveMine(tasks, meta) {
    store.saveBoard({ uid, name: user.name, tasks, meta }).catch(setError);
  }

  // First visit: create my board. In cloud mode, bring along any tasks this
  // browser saved with the old single-user version.
  useEffect(() => {
    if (!boards || !uid || boards[uid]) return;
    const legacy = store.mode === 'cloud';
    const tasks = legacy ? normalizeTasks(readJSON(LEGACY_TASKS_KEY, [])) : [];
    const meta = legacy ? readJSON(LEGACY_META_KEY, null) : null;
    const next = applyRollover(tasks, meta);
    saveMine(next.tasks, next.meta);
  }, [boards, uid]);

  // At a day boundary, one-offs from the finished day drop off the board.
  // Make sure that day is in the history first, so what was missed stays
  // visible in the calendar even if the app wasn't open when the day ended.
  useEffect(() => {
    if (!rolled?.changed || !days) return;
    const date = mine?.meta?.day;
    if (date && date !== rolled.meta.day) {
      const tasks = tasksUpTo(normalizeTasks(mine.tasks), 'daily', date);
      const record = dayRecord(uid, date, tasks);
      const existing = days.find((d) => d.uid === uid && d.date === date);
      // The saved entry can lag the board (e.g. the tab closed right after the
      // last task was ticked), so keep whichever has more done.
      if (tasks.length && (!existing || record.completed > existing.completed)) {
        record.added = Math.max(record.added, existing?.added ?? 0);
        store.saveDay(record).catch(setError);
      }
    }
    saveMine(rolled.tasks, rolled.meta);
  });

  // Keep today's history entry in step with my daily board.
  useEffect(() => {
    if (!rolled || rolled.changed || !days) return;
    const date = rolled.meta.day;
    const tasks = currentTasksFor(rolled.tasks, 'daily');
    const record = dayRecord(uid, date, tasks);
    const existing = days.find((d) => d.uid === uid && d.date === date);
    if (!existing && record.items.length === 0) return;
    // Never lower today's count: a task added and then deleted still counts as added.
    record.added = Math.max(record.added, existing?.added ?? 0);
    if (
      existing &&
      signature(existing.items) === signature(record.items) &&
      (existing.added ?? 0) === record.added
    ) {
      return;
    }
    store.saveDay(record).catch(setError);
  });

  // Everyone's board, rolled over for display (a buddy who hasn't opened the
  // app today shouldn't appear to have already finished today's routines).
  const todayISO = todayLocalISO();
  const members = Object.values(boards ?? {})
    .map((b) => {
      const r = applyRollover(normalizeTasks(b.tasks), b.meta);
      const streak = computeStreaks(
        days ?? [],
        b.uid,
        todayISO,
        summarize(currentTasksFor(r.tasks, 'daily'))
      );
      // The best run can be older than the loaded history, so keep the max.
      streak.best = Math.max(streak.best, r.meta.bestStreak ?? 0);
      return { uid: b.uid, name: b.name, tasks: r.tasks, streak, pastWeeks: r.meta.pastWeeks ?? [] };
    })
    .sort((a, b) => (a.uid === uid ? -1 : b.uid === uid ? 1 : a.name.localeCompare(b.name)));

  // Remember my longest streak; the loaded history only goes back so far.
  const myBest = members.find((m) => m.uid === uid)?.streak.best ?? 0;
  useEffect(() => {
    if (!rolled || rolled.changed || !days) return;
    if (myBest > (rolled.meta.bestStreak ?? 0)) {
      saveMine(rolled.tasks, { ...rolled.meta, bestStreak: myBest });
    }
  });

  // My daily routine tasks: what a missed day most likely contained.
  const routines = (rolled ? currentTasksFor(rolled.tasks, 'daily') : []).filter((t) => t.routine);

  // Apply `change(items)` to a recent day's history entry (creating it if the
  // day has none). `change` returns { items, added? } or null for no change.
  function editPastDay(date, change) {
    if (!uid || !days || !canEditDay(date, todayISO)) return;
    const existing = days.find((d) => d.uid === uid && d.date === date);
    const result = change(existing?.items ?? []);
    if (!result) return;
    const { id, ...rest } = existing ?? { uid, date, added: 0 }; // `id` is added when reading
    const { total, completed, pct } = summarize(result.items);
    store
      .saveDay({ ...rest, items: result.items, total, completed, pct, added: (rest.added ?? 0) + (result.added ?? 0) })
      .catch(setError);
  }

  return {
    ready: Boolean(rolled),
    daysReady: days !== null,
    error,
    members,
    days: days ?? [],
    comments,
    updateTasks(fn) {
      if (rolled) saveMine(fn(rolled.tasks), rolled.meta);
    },
    // Update progress of an unfinished task on a recent day (100 = done).
    // Edits that day's history entry only: the task does not come back onto
    // today's board.
    setPastProgress(date, index, progress) {
      editPastDay(date, (items) =>
        !items[index] || items[index].status === 'completed' || items[index].progress === progress
          ? null
          : { items: items.map((it, i) => (i === index ? withProgress(it, progress) : it)) }
      );
    },
    // Add tasks to a recent day that was missed (or never opened). `entries`
    // are { title, done }. They count as added that day.
    addPastTasks(date, entries) {
      const fresh = entries
        .filter((e) => e.title.trim())
        .map((e) => pastItem(e.title.trim(), e.done, e));
      if (!fresh.length) return;
      editPastDay(date, (items) => ({ items: [...items, ...fresh], added: fresh.length }));
    },
    // Copy my routine tasks onto a recent day that has no record.
    addPastRoutines(date) {
      const fresh = routines.map((t) => pastItem(t.title, false, t));
      editPastDay(date, (items) => (items.length ? null : { items: fresh, added: fresh.length }));
    },
    routineCount: routines.length,
    // Same for last week: edits the saved week, not the current board.
    setPastWeekProgress(weekEnd, index, progress) {
      const weeks = rolled?.meta.pastWeeks ?? [];
      const week = weeks.find((w) => w.weekEnd === weekEnd);
      const item = week?.items[index];
      if (!item || !canEditWeek(weekEnd, todayISO) || item.status === 'completed' || item.progress === progress) return;
      const items = week.items.map((it, i) => (i === index ? withProgress(it, progress) : it));
      const { completed, pct } = summarize(items);
      const pastWeeks = weeks.map((w) => (w === week ? { ...w, items, completed, pct } : w));
      saveMine(rolled.tasks, { ...rolled.meta, pastWeeks });
    },
    addComment(boardUid, date, text) {
      store
        .addComment({
          boardUid,
          date,
          text,
          authorUid: uid,
          authorName: user.name,
          createdAt: new Date().toISOString(),
        })
        .catch(setError);
    },
    deleteComment(id) {
      store.deleteComment(id).catch(setError);
    },
  };
}
