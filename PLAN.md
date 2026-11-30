# Build Plan — Todo Kanban Dashboard

## Goal

A dashboard with two tabs — **Daily** and **Weekly** — each showing a kanban board
(To-do / In Progress / Completed) with per-task progress bars and aggregate
infographics of completion for the day and the week.

## Features

1. **Tabs**: Daily and Weekly, each with its own independent task list.
2. **Kanban**: three columns per tab; cards move between columns by drag & drop.
3. **Task cards**: title, Low/Medium/High priority badge (color-coded), automatic
   due label (daily → today, weekly → end of that week), progress bar with
   slider (0–100%).
4. **Progress rules**: dropping a card on Completed sets it to 100%; sliding a
   card to 100% auto-moves it to Completed.
5. **Add / edit / delete** tasks via a modal form.
6. **Infographics per tab**: completion ring (% of tasks done), average progress
   bar, per-column counts — answering "how much did I complete today / this week".
7. **Persistence**: localStorage under a single versioned key.
8. **Recurrence**: tasks are Routine or One-off (chosen at creation). At the
   day/week boundary routine tasks reset to To-do (progress 0); completed
   one-offs are removed; unfinished one-offs carry over. Delete removes
   permanently at any time.

## Steps

1. Scaffold Vite + React (package.json, vite.config.js, index.html, src/).
2. Data layer: `storage.js` (load/save), task factory.
3. App shell: header, tab switcher, task state + persistence wiring.
4. `Board` / `Column` / `TaskCard` with native HTML5 drag & drop.
5. `TaskModal` for add/edit; delete from the card.
6. Progress slider on cards + auto-complete rule.
7. `StatsPanel` infographics (SVG completion ring + CSS bars + counts).
8. Styling: dark dashboard theme, priority colors, responsive columns.
9. Run dev server and verify every flow end-to-end.

## Out of scope (for now)

- Backend / multi-device sync
- Reminders, notifications
- Linking daily tasks to weekly goals
- Historical progress over past days/weeks (stats reflect current board state)
