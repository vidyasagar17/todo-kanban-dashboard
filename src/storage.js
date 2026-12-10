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
// their scheduled dueDate so future and overdue dates are preserved.
export function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.map((t) => {
    const routine = t.routine ?? true;
    return {
      ...t,
      routine,
      dueDate: routine || !t.dueDate ? dueDateFor(t.board, new Date()) : t.dueDate,
    };
  });
}

export function createTask({ board, title, priority, routine, dueDate }) {
  const isRoutine = routine ?? true;
  return {
    id: crypto.randomUUID(),
    board,
    status: 'todo',
    title,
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

// Boundary rollover: when a new day (daily board) or week (weekly board)
// starts, routine tasks return to To-do with progress 0; completed
// one-off tasks are removed; unfinished one-offs carry over unchanged.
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
    } else if (
      t.status !== 'completed' ||
      (t.board === 'daily' ? t.dueDate >= now.day : t.dueDate > meta.weekEnd)
    ) {
      next.push(t);
    }
    // completed one-offs from past periods are dropped at the boundary
  }
  return { tasks: next, meta: now, changed: true };
}

// Tasks that count toward the current day/week (future one-offs excluded).
export function currentTasksFor(tasks, board) {
  const cutoff = dueDateFor(board, new Date());
  return tasks.filter((t) => t.board === board && (t.routine || t.dueDate <= cutoff));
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
