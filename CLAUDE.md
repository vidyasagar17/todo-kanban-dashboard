# Todo Kanban Dashboard

Study buddy productivity dashboard: each person has Daily and Weekly kanban boards;
both can see each other's progress and comment on each day.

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
- Persistence: Firebase (Google auth + Firestore) when `src/firebaseConfig.js` is
  filled in; otherwise localStorage. `?demo` simulates two users locally. See SETUP.md.

## Architecture

- `src/main.jsx` — entry point
- `src/App.jsx` — sign-in gate and dashboard layout
- `src/useSharedData.js` — subscribes to boards/days/comments; rollover and daily history
- `src/store/` — `firebaseStore.js` and `localStore.js`, same interface
- `src/storage.js` — pure task helpers + day/week rollover
- `src/dates.js` — local-date helpers and automatic due-date rule
- `src/streaks.js` — streak rule (`STREAK_MIN_PCT`), current/best streak, streak history, day status, milestones
- `src/components/Board.jsx` — kanban board for one tab (filters tasks by `board`)
- `src/components/Column.jsx` — one status column, drag-over/drop target
- `src/components/TaskCard.jsx` — title, priority badge, due label, progress slider, edit/delete
- `src/components/TaskModal.jsx` — add/edit form (title, notes, priority, routine/one-off type)
- `src/components/ConfirmDialog.jsx` — styled delete confirmation (no native confirm())
- `src/components/BuddyBar.jsx` — each person's today/week progress; picks whose board to view
- `src/components/DayLog.jsx` — last 7 days per person with comment threads
- `src/components/StatsPanel.jsx` — infographics: completion ring, average progress, per-column counts
- `src/components/InsightsPanel.jsx` — Insights tab: tiles, milestone badges, 7/30/90-day range switch; lays out the charts
- `src/components/chartUtils.js` — shared chart helpers (date ranges, colours, `breakdown`, `useChartHover`, `useMeasuredWidth`)
- `src/components/ChartCard.jsx`, `LineChart.jsx`, `BarChart.jsx`, `ChartTooltip.jsx` — generic hand-built SVG chart pieces. Charts measure their container and draw at real pixel width (readable on phones); hover shows a crosshair tooltip
- `src/components/StreakHero.jsx` — Insights headline card: flame, ring toward the next badge, status, medal badges
- `src/components/Celebration.jsx` — confetti + toast, fired from `App.jsx` on a secured streak day, perfect day or newly unlocked badge (only after the first full load)
- `TrendChart`, `AddedCompletedChart`, `Heatmap`, `BreakdownChart`, `HeadToHead` (+ weekday bars and completed-per-day / streak-history bars in InsightsPanel) — the individual charts
- `src/components/MissedCalendar.jsx` — month calendar; hover/tap a day to see what was done and missed
- `src/components/PastDays.jsx` / `PastTaskForm.jsx` — daily-board catch-up for the last 3 days and the add-a-past-task form (also used in the calendar)
- `src/components/CatchUp.jsx` — last week's unfinished tasks with progress sliders (Weekly tab); `PastProgress.jsx` — the slider + Done control used by all catch-up views
- `src/components/StreakTile.jsx` — Day/Week bento tile: streak number, last-7-days dots, next-step message
- `src/components/WeeklyHistory.jsx` — Insights card listing recent finished weeks and what was missed
- `src/components/StreakBadge.jsx` — flame + current streak (header and buddy cards)

## Data model

Firestore: `boards/{uid}` `{uid, name, tasks, meta}`, `days/{uid_date}` (daily
snapshot), `comments/{id}` `{boardUid, date, authorUid, authorName, text, createdAt}`.
Access rules are in `firestore.rules`. A `days` doc is `{uid, date, total, completed, pct, added, items:[{title, status, progress, notes, priority, routine, createdAt}]}` (`added` = daily tasks created that date; `priority`/`routine`/`createdAt`/`added` only exist on days saved after they were introduced, so charts using them treat older days as missing);
about 90 days of them are loaded for streaks, the calendar and charts. `boards/{uid}.meta` also holds `bestStreak`. Each task:

```js
{
  id: string,          // crypto.randomUUID()
  board: 'daily' | 'weekly',
  status: 'todo' | 'inprogress' | 'completed',
  title: string,
  notes: string,           // optional extra detail, max 1000 chars; '' when empty
  priority: 'low' | 'medium' | 'high',
  routine: boolean,        // true = repeats each day/week; false = one-off
  dueDate: string,         // 'YYYY-MM-DD' — automatic, never user-entered
  progress: number,        // 0–100
  createdAt: string        // ISO timestamp
}
```

## Behavior rules

- Boundary rollover (start of a new day for daily tasks; new week, Monday,
  for weekly ones): routine tasks return to To-do with progress 0. One-off
  tasks from the finished period are removed whether or not they were done —
  nothing carries over, and there is no overdue state or label. One-offs
  scheduled for later stay. `applyRollover` in storage.js handles this, runs
  on load and once a minute, and tracks the last-seen day/week in the board's
  `meta`. Before a missed day's tasks drop off, `useSharedData` makes sure
  that day has a `days` snapshot, so the calendar can still show what was
  missed. Deleting a task is how it leaves the board immediately.
- Due dates are automatic and always the current period: daily → today,
  weekly → the Sunday ending this week (week runs Mon–Sun).
- Streaks: a day counts when it has daily tasks and at least
  `STREAK_MIN_PCT` (20%) of them are completed. The current streak counts
  back from today if today counts, otherwise from yesterday (today never
  breaks it). Days with no record are misses. Weekly misses are kept in `pastWeeks` but don't count toward streaks. The charts leave today out of
  averages and trends until it is over.
- Late completion: the last `GRACE_DAYS` (3) days stay editable, so a few
  days away can be filled in. `PastDays` (daily board) and the Insights
  calendar let you set progress on unfinished tasks with a slider (`PastProgress`, saved on release; 100% completes, `setPastProgress`), add tasks
  to a day (`addPastTasks`, usually "Already done"), or drop your routine
  tasks onto a day that has no record (`addPastRoutines`). All of this edits
  the day's history entry only (`editPastDay` in `useSharedData`); nothing
  returns to today's board. Backfilled days count toward streaks. Older days
  and buddies' days are read-only. At rollover the saved entry is refreshed
  if the board had more tasks done than the entry.
- Weekly history: `applyRollover` saves the finished week (items, counts)
  into `board.meta.pastWeeks` (newest first, `MAX_PAST_WEEKS` = 12) before
  its tasks are dropped. No Firestore rules change is needed because it lives in
  the owner's board doc, which the buddy can already read. Last week is
  editable for `WEEK_GRACE_DAYS` (Mon–Wed) via `setPastWeekProgress`,
  from the Weekly tab's catch-up card or the Insights "Weekly history" card.
  Weeks don't affect streaks.
- Dropping a card on Completed sets `progress` to 100.
- Setting the progress slider to 100 auto-moves the card to Completed.
- Lowering a Completed card's slider below 100 moves it back to In Progress.
- Dragging a card out of Completed leaves its progress value untouched.
- Stats are computed per board: completion % = completed / total tasks;
  average progress = mean of all cards' `progress` on that board.

## Conventions

- Functional components with hooks only.
- Shared data comes from `useSharedData`; passed down via props (no context/state library at this size).
- CSS classes are kebab-case, prefixed by component (e.g. `.task-card`, `.stats-panel`).

## Layout (bento)

- Day/Week pages are a 12-column CSS grid (`.bento` in `App.jsx`): Today
  tile (`StatsPanel`, 5) + `StreakTile` (3) + people switcher (`BuddyBar`,
  4), then the board (8) beside a rail (4: Catch up, Upcoming), then the
  check-in (12). Insights uses `.insight-top` and a 12-column
  `.insight-section-body`; wrap a chart in `<div className="span-N">` to size it.
- Everything is a `.tile` (shared surface, border, radius via `--radius-tile`).
  The bento rules are the last section of `styles.css` and override the base
  rules above them, so edit there first.
- ≤1100px the grid reflows to wider spans, ≤700px to one column. ≤640px the
  tabs become a fixed bottom nav and the header stops being sticky.
- Catch up (`PastDays`) is collapsed to a one-line summary by default so the
  board stays first.
