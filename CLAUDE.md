# Todo Kanban Dashboard

Personal productivity dashboard: two kanban boards (Daily and Weekly) with per-task
progress tracking and completion infographics.

## Commands

- `npm install` — install dependencies
- `npm run dev` — start dev server (Vite, http://localhost:5173)
- `npm run build` — production build to `dist/`
- `npm run preview` — serve the production build locally

## Stack

- React 18 + Vite, plain JavaScript + JSX (no TypeScript)
- Plain CSS in `src/styles.css` — no CSS framework
- Native HTML5 drag-and-drop — no DnD library
- Infographics hand-built with SVG/CSS — no chart library
- Persistence: browser localStorage (key `kanban.tasks.v1`)

## Architecture

- `src/main.jsx` — entry point
- `src/App.jsx` — owns the task list and active tab (Daily/Weekly), wires persistence
- `src/storage.js` — load/save tasks to localStorage + day/week rollover
- `src/dates.js` — local-date helpers and automatic due-date rule
- `src/components/Board.jsx` — kanban board for one tab (filters tasks by `board`)
- `src/components/Column.jsx` — one status column, drag-over/drop target
- `src/components/TaskCard.jsx` — title, priority badge, due label, progress slider, edit/delete
- `src/components/TaskModal.jsx` — add/edit form (title, priority, routine/one-off type)
- `src/components/ConfirmDialog.jsx` — styled delete confirmation (no native confirm())
- `src/components/StatsPanel.jsx` — infographics: completion ring, average progress, per-column counts

## Data model

Single flat array of tasks in localStorage:

```js
{
  id: string,          // crypto.randomUUID()
  board: 'daily' | 'weekly',
  status: 'todo' | 'inprogress' | 'completed',
  title: string,
  priority: 'low' | 'medium' | 'high',
  routine: boolean,        // true = repeats each day/week; false = one-off
  dueDate: string,         // 'YYYY-MM-DD' — automatic, never user-entered
  progress: number,        // 0–100
  createdAt: string        // ISO timestamp
}
```

## Behavior rules

- Boundary rollover (start of a new day for daily tasks; new week, Monday,
  for weekly ones): routine tasks return to To-do with progress 0;
  completed one-off tasks are removed from the board; unfinished one-offs
  carry over. `applyRollover` in storage.js handles this, runs on load and
  once a minute, and tracks the last-seen day/week under `kanban.meta.v1`.
  Deleting a task is how it leaves the board immediately.
- Due dates are automatic and always the current period: daily → today,
  weekly → the Sunday ending this week (week runs Mon–Sun). There is no
  overdue state — incomplete tasks simply reset at the boundary.
- Dropping a card on Completed sets `progress` to 100.
- Setting the progress slider to 100 auto-moves the card to Completed.
- Lowering a Completed card's slider below 100 moves it back to In Progress.
- Dragging a card out of Completed leaves its progress value untouched.
- Stats are computed per board: completion % = completed / total tasks;
  average progress = mean of all cards' `progress` on that board.

## Conventions

- Functional components with hooks only.
- All state lives in `App`; passed down via props (no context/state library at this size).
- CSS classes are kebab-case, prefixed by component (e.g. `.task-card`, `.stats-panel`).
