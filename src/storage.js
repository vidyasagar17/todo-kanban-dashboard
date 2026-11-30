import { dueDateFor, todayLocalISO } from './dates.js';

const STORAGE_KEY = 'kanban.tasks.v1';
const META_KEY = 'kanban.meta.v1';

export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Routine tasks always target the current period; one-off tasks keep
    // their scheduled dueDate so future and overdue dates are preserved.
    return parsed.map((t) => {
      const routine = t.routine ?? true;
      return {
        ...t,
        routine,
        dueDate: routine || !t.dueDate ? dueDateFor(t.board, new Date()) : t.dueDate,
      };
    });
  } catch {
    return [];
  }
}

export function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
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

function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Boundary rollover: when a new day (daily board) or week (weekly board)
// starts, routine tasks return to To-do with progress 0; completed
// one-off tasks are removed; unfinished one-offs carry over unchanged.
// The last-seen day/week lives under META_KEY. Returns the input array
// unchanged (same reference) when no boundary was crossed.
export function applyRollover(tasks) {
  const day = todayLocalISO();
  const weekEnd = dueDateFor('weekly', new Date());
  const meta = loadMeta();

  if (!meta) {
    localStorage.setItem(META_KEY, JSON.stringify({ day, weekEnd }));
    return tasks;
  }
  if (meta.day === day && meta.weekEnd === weekEnd) return tasks;

  const next = [];
  for (const t of tasks) {
    const crossed =
      (t.board === 'daily' && meta.day !== day) ||
      (t.board === 'weekly' && meta.weekEnd !== weekEnd);
    if (!crossed) {
      next.push(t);
    } else if (t.routine) {
      next.push({ ...t, status: 'todo', progress: 0, dueDate: dueDateFor(t.board, new Date()) });
    } else if (
      t.status !== 'completed' ||
      (t.board === 'daily' ? t.dueDate >= day : t.dueDate > meta.weekEnd)
    ) {
      next.push(t);
    }
    // completed one-offs from past periods are dropped at the boundary
  }
  localStorage.setItem(META_KEY, JSON.stringify({ day, weekEnd }));
  return next;
}
