import { useEffect, useMemo, useState } from 'react';
import { loadTasks, saveTasks, createTask, applyRollover } from './storage.js';
import { dueDateFor, nextPeriodDueDateFor } from './dates.js';
import Board from './components/Board.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import TaskModal from './components/TaskModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import UpcomingSection from './components/UpcomingSection.jsx';

const BOARDS = [
  { id: 'daily', label: 'Day-to-day', statsLabel: 'today' },
  { id: 'weekly', label: 'Weekly', statsLabel: 'this week' },
];

export default function App() {
  const [tasks, setTasks] = useState(() => applyRollover(loadTasks()));
  const [activeBoard, setActiveBoard] = useState('daily');
  const [modal, setModal] = useState(null); // null | { task? }
  const [confirmDelete, setConfirmDelete] = useState(null); // task | null

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Catch day/week boundaries while the app stays open; applyRollover
  // returns the same reference when nothing changed, so React bails out.
  useEffect(() => {
    const id = setInterval(() => setTasks((prev) => applyRollover(prev)), 60_000);
    return () => clearInterval(id);
  }, []);

  const periodCutoff = dueDateFor(activeBoard, new Date());

  const { currentTasks, upcomingTasks } = useMemo(() => {
    const active = [];
    const upcoming = [];
    for (const t of tasks) {
      if (t.board !== activeBoard) continue;
      if (t.routine || t.dueDate <= periodCutoff) {
        active.push(t);
      } else {
        upcoming.push(t);
      }
    }
    upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return { currentTasks: active, upcomingTasks: upcoming };
  }, [tasks, activeBoard, periodCutoff]);

  function patchTask(id, patch) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function handleSave(fields) {
    if (modal?.task) {
      patchTask(modal.task.id, fields);
    } else {
      setTasks((prev) => [...prev, createTask({ ...fields, board: activeBoard })]);
    }
    setModal(null);
  }

  function moveTask(id, status) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status, progress: status === 'completed' ? 100 : t.progress }
          : t
      )
    );
  }

  function setProgress(id, progress) {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const status =
          progress >= 100
            ? 'completed'
            : t.status === 'completed'
              ? 'inprogress'
              : t.status;
        return { ...t, progress, status };
      })
    );
  }

  function requestDelete(id) {
    setConfirmDelete(tasks.find((t) => t.id === id) ?? null);
  }

  function confirmDeleteTask() {
    setTasks((prev) => prev.filter((t) => t.id !== confirmDelete.id));
    setConfirmDelete(null);
  }

  const board = BOARDS.find((b) => b.id === activeBoard);

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Task Dashboard</h1>
          <p className="app-date">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <div className="header-actions">
          <div className="tabs" role="tablist">
            {BOARDS.map((b) => (
              <button
                key={b.id}
                role="tab"
                aria-selected={b.id === activeBoard}
                className={`tab ${b.id === activeBoard ? 'active' : ''}`}
                onClick={() => setActiveBoard(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
          <button className="btn-primary" onClick={() => setModal({})}>
            + New Task
          </button>
        </div>
      </header>

      <StatsPanel tasks={currentTasks} periodLabel={board.statsLabel} />

      <Board
        tasks={currentTasks}
        onMove={moveTask}
        onEdit={(task) => setModal({ task })}
        onDelete={requestDelete}
        onProgress={setProgress}
      />

      <UpcomingSection
        tasks={upcomingTasks}
        board={activeBoard}
        onPlanNext={() =>
          setModal({
            defaultRoutine: false,
            defaultDueDate: nextPeriodDueDateFor(activeBoard),
          })
        }
        onMoveToCurrent={(id) => patchTask(id, { dueDate: periodCutoff })}
        onEdit={(task) => setModal({ task })}
        onDelete={requestDelete}
      />

      {modal && (
        <TaskModal
          task={modal.task}
          board={activeBoard}
          boardLabel={board.label}
          defaultRoutine={modal.defaultRoutine}
          defaultDueDate={modal.defaultDueDate}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          message="Delete this task?"
          detail={`“${confirmDelete.title}” will be removed permanently.`}
          onConfirm={confirmDeleteTask}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
