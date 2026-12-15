import { dueDateFor, todayLocalISO } from './dates.js';

// Keys used by the original single-user app. Still read so existing tasks
// carry over into the shared version.
export const LEGACY_TASKS_KEY = 'kanban.tasks.v1';
export const LEGACY_META_KEY = 'kanban.meta.v1';

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// Routine tasks always target the current period; one-off tasks keep
// their scheduled dueDate so future dates are preserved.
export function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.map((t) => {
    const routine = t.routine ?? true;
    return {
      ...t,
      routine,
      notes: t.notes ?? '',
      dueDate: routine || !t.dueDate ? dueDateFor(t.board, new Date()) : t.dueDate,
    };
  });
}

export function createTask({ board, title, notes, priority, routine, dueDate }) {
  const isRoutine = routine ?? true;
  return {
    id: crypto.randomUUID(),
    board,
    status: 'todo',
    title,
    notes: notes ?? '',
    priority,
    routine: isRoutine,
    dueDate: isRoutine ? dueDateFor(board, new Date()) : (dueDate || dueDateFor(board, new Date())),
    progress: 0,
    createdAt: new Date().toISOString(),
  };
}

export function currentMeta() {
  return { day: todayLocalISO(), weekEnd: dueDateFor('weekly', new Date()) };
}

// How many finished weeks are kept in `meta.pastWeeks`.
export const MAX_PAST_WEEKS = 12;

// Snapshot of the weekly board for the week ending `weekEnd`.
export function weekRecord(tasks, weekEnd) {
  const items = tasksUpTo(tasks, 'weekly', weekEnd).map(
    ({ title, status, progress, notes, priority, routine }) => ({
      title,
      status,
      progress,
      notes: notes ?? '',
      priority: priority ?? 'medium',
      routine: Boolean(routine),
    })
  );
  const { total, completed, pct } = summarize(items);
  return { weekEnd, total, completed, pct, items };
}

// Boundary rollover: when a new day (daily board) or week (weekly board)
// starts, routine tasks return to To-do with progress 0. One-off tasks from
// the finished period leave the board whether or not they were completed —
// nothing carries over. Missed ones live on in the daily history (see
// missedSnapshot in useSharedData). One-offs scheduled for later stay.
// A finished week is saved to meta.pastWeeks before its tasks are dropped.
// Pure: returns { tasks, meta, changed }.
export function applyRollover(tasks, meta) {
  const now = currentMeta();
  if (!meta) return { tasks, meta: now, changed: true };
  if (meta.day === now.day && meta.weekEnd === now.weekEnd) {
    return { tasks, meta, changed: false };
  }

  const next = [];
  for (const t of tasks) {
    const crossed =
      (t.board === 'daily' && meta.day !== now.day) ||
      (t.board === 'weekly' && meta.weekEnd !== now.weekEnd);
    if (!crossed) {
      next.push(t);
    } else if (t.routine) {
      next.push({ ...t, status: 'todo', progress: 0, dueDate: dueDateFor(t.board, new Date()) });
    } else if (t.board === 'daily' ? t.dueDate >= now.day : t.dueDate > meta.weekEnd) {
      next.push(t); // scheduled for the new period or later
    }
  }
  // Spread keeps extra meta fields (e.g. bestStreak) across the boundary.
  const nextMeta = { ...meta, ...now };
  if (meta.weekEnd !== now.weekEnd) {
    const record = weekRecord(tasks, meta.weekEnd);
    const past = (meta.pastWeeks ?? []).filter((w) => w.weekEnd !== meta.weekEnd);
    if (record.total) past.unshift(record);
    nextMeta.pastWeeks = past.sort((a, b) => b.weekEnd.localeCompare(a.weekEnd)).slice(0, MAX_PAST_WEEKS);
  }
  return { tasks: next, meta: nextMeta, changed: true };
}

// Tasks that count toward a period ending at `cutoff` (future one-offs excluded).
export function tasksUpTo(tasks, board, cutoff) {
  return tasks.filter((t) => t.board === board && (t.routine || t.dueDate <= cutoff));
}

// Tasks that count toward the current day/week.
export function currentTasksFor(tasks, board) {
  return tasksUpTo(tasks, board, dueDateFor(board, new Date()));
}

export function summarize(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  return {
    total,
    completed,
    pct: total ? Math.round((completed / total) * 100) : 0,
    avg: total ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / total) : 0,
  };
}
