import { useEffect, useRef, useState } from 'react';
import { createTask, currentTasksFor, summarize } from './storage.js';
import { useSharedData } from './useSharedData.js';
import { dueDateFor, formatShortDate, nextPeriodDueDateFor, todayLocalISO } from './dates.js';
import Board from './components/Board.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import TaskModal from './components/TaskModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import UpcomingSection from './components/UpcomingSection.jsx';
import BuddyBar from './components/BuddyBar.jsx';
import DayLog from './components/DayLog.jsx';
import InsightsPanel from './components/InsightsPanel.jsx';
import StreakBadge from './components/StreakBadge.jsx';
import Celebration from './components/Celebration.jsx';
import StreakTile from './components/StreakTile.jsx';
import CatchUp from './components/CatchUp.jsx';
import PastDays from './components/PastDays.jsx';
import { MILESTONES, canEditWeek } from './streaks.js';

const BOARDS = [
  { id: 'daily', label: 'Day-to-day', statsLabel: 'today' },
  { id: 'weekly', label: 'Weekly', statsLabel: 'this week' },
];
const NO_STREAK = { current: 0, best: 0, todayDone: false, atRisk: false, needed: 0 };
const TABS = [...BOARDS, { id: 'insights', label: 'Insights' }];

export default function App({ store }) {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [signInError, setSignInError] = useState(null);

  useEffect(() => store.onUser(setUser), [store]);

  if (user === undefined) return <p className="app-message">Loading…</p>;

  if (!user) {
    return (
      <div className="app-message">
        <h1>Study Buddy Dashboard</h1>
        <p>Sign in to see your tasks and your buddy’s progress.</p>
        <button
          className="btn-primary"
          onClick={() => store.signIn().catch((e) => setSignInError(e.message))}
        >
          Sign in with Google
        </button>
        {signInError && <p className="app-error">{signInError}</p>}
      </div>
    );
  }

  // Keyed by user so view state resets when the account changes.
  return <Dashboard key={user.uid} store={store} user={user} />;
}

function Dashboard({ store, user }) {
  const data = useSharedData(store, user);
  const [view, setView] = useState('daily'); // 'daily' | 'weekly' | 'insights'
  const [viewingUid, setViewingUid] = useState(user.uid);
  const [modal, setModal] = useState(null); // null | { task? }
  const [confirmDelete, setConfirmDelete] = useState(null); // task | null
  const [celebration, setCelebration] = useState(null); // { id, text } | null

  // Celebrate when my streak day is secured, a perfect day lands or a badge
  // unlocks. Only reacts to changes after the first full load.
  const meNow = data.members.find((m) => m.uid === user.uid);
  const myStreak = meNow?.streak;
  const myTodayAll = meNow ? summarize(currentTasksFor(meNow.tasks, 'daily')) : null;
  const perfectNow = Boolean(myTodayAll?.total) && myTodayAll.completed === myTodayAll.total;
  const loaded = data.ready && data.daysReady && Boolean(myStreak);
  const prevRef = useRef(null);
  useEffect(() => {
    if (!loaded) return;
    const prev = prevRef.current;
    prevRef.current = { done: myStreak.todayDone, current: myStreak.current, perfect: perfectNow };
    if (!prev) return;
    const badge = MILESTONES.find((m) => prev.current < m && myStreak.current >= m);
    let text = null;
    if (badge) text = `🏅 ${badge}-day streak badge unlocked!`;
    else if (!prev.perfect && perfectNow) text = '🎉 Perfect day — every task done!';
    else if (!prev.done && myStreak.todayDone) {
      text = myStreak.current > 1 ? `🔥 ${myStreak.current}-day streak!` : '🔥 Streak started!';
    }
    if (text) setCelebration({ id: Date.now(), text });
  }, [loaded, myStreak?.todayDone, myStreak?.current, perfectNow]);

  if (data.error) {
    return (
      <div className="app-message">
        <h1>Couldn’t load the dashboard</h1>
        <p className="app-error">
          {data.error.code === 'permission-denied'
            ? 'This Google account isn’t on the study buddy list in the Firestore rules.'
            : data.error.message}
        </p>
        {store.signOut && (
          <button className="btn-ghost" onClick={store.signOut}>
            Sign out
          </button>
        )}
      </div>
    );
  }
  if (!data.ready) return <p className="app-message">Loading…</p>;

  const activeBoard = view === 'insights' ? 'daily' : view;
  const me = data.members.find((m) => m.uid === user.uid);
  const tasks = me.tasks;
  const setTasks = data.updateTasks;
  const lastWeek = me.pastWeeks?.find((w) => canEditWeek(w.weekEnd, todayLocalISO())) ?? null;

  // The demo lists both people even before the second one has a board.
  const members =
    store.mode === 'demo'
      ? store.users
          .map((u) => data.members.find((m) => m.uid === u.uid) ?? { ...u, tasks: [], streak: NO_STREAK })
          .sort((a, b) => (a.uid === user.uid ? -1 : b.uid === user.uid ? 1 : 0))
      : data.members;
  const shown =
    members.find((m) => m.uid === viewingUid) ?? members.find((m) => m.uid === user.uid);
  const isMine = shown.uid === user.uid;
  const shownToday = summarize(currentTasksFor(shown.tasks, 'daily'));

  const periodCutoff = dueDateFor(activeBoard, new Date());
  const currentTasks = currentTasksFor(shown.tasks, activeBoard);
  const upcomingTasks = shown.tasks
    .filter((t) => t.board === activeBoard && !currentTasks.includes(t))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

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
          <h1>{store.mode === 'solo' ? 'Task Dashboard' : 'Study Buddy Dashboard'}</h1>
          <div className="app-subline">
            <p className="app-date">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <StreakBadge streak={me.streak} />
          </div>
        </div>
        <div className="header-actions">
          <div className="tabs" role="tablist">
            {TABS.map((b) => (
              <button
                key={b.id}
                role="tab"
                aria-selected={b.id === view}
                className={`tab ${b.id === view ? 'active' : ''}`}
                onClick={() => setView(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
          {view !== 'insights' && isMine && (
            <button className="btn-primary" onClick={() => setModal({})}>
              + New Task
            </button>
          )}
          {store.mode === 'demo' && (
            <button
              className="btn-ghost"
              onClick={() => store.switchUser(user.uid === 'me' ? 'buddy' : 'me')}
            >
              Demo: switch to {user.uid === 'me' ? 'Buddy' : 'Me'}
            </button>
          )}
          {store.signOut && (
            <button className="btn-ghost" onClick={store.signOut}>
              Sign out
            </button>
          )}
        </div>
      </header>

      {!isMine && (
        <p className="viewing-note">You’re viewing {shown.name}’s board (read-only).</p>
      )}

      {view === 'insights' ? (
        <>
          {store.mode !== 'solo' && (
            <BuddyBar
              className="buddy-strip"
              members={members}
              myUid={user.uid}
              viewingUid={shown.uid}
              onView={setViewingUid}
            />
          )}
          <InsightsPanel
            members={members}
            shown={shown}
            days={data.days}
            onProgress={isMine ? data.setPastProgress : null}
            onWeekProgress={isMine ? data.setPastWeekProgress : null}
            onAddPast={isMine ? data.addPastTasks : null}
            onAddPastRoutines={isMine ? data.addPastRoutines : null}
            routineCount={data.routineCount}
          />
        </>
      ) : (
        <main className={`bento ${store.mode === 'solo' ? 'is-solo' : ''}`}>
          <StatsPanel className="bento-today" tasks={currentTasks} periodLabel={board.statsLabel} />
          <StreakTile
            className="bento-streak"
            streak={shown.streak}
            days={data.days}
            uid={shown.uid}
            mine={isMine}
            perfect={shownToday.total > 0 && shownToday.completed === shownToday.total}
          />
          {store.mode !== 'solo' && (
            <BuddyBar
              className="bento-people"
              members={members}
              myUid={user.uid}
              viewingUid={shown.uid}
              onView={setViewingUid}
            />
          )}

          <div className="bento-board">
            <Board
              tasks={currentTasks}
              onMove={moveTask}
              onEdit={(task) => setModal({ task })}
              onDelete={requestDelete}
              onProgress={setProgress}
              readOnly={!isMine}
            />
          </div>

          <aside className="bento-rail">
            {isMine && view === 'daily' && (
              <PastDays
                days={data.days.filter((d) => d.uid === user.uid)}
                todayISO={todayLocalISO()}
                routineCount={data.routineCount}
                onProgress={data.setPastProgress}
                onAdd={data.addPastTasks}
                onAddRoutines={data.addPastRoutines}
              />
            )}
            {isMine && view === 'weekly' && lastWeek && (
              <CatchUp
                title={`Last week · ending ${formatShortDate(lastWeek.weekEnd)}`}
                hint="Finished something after the week ended? Update it to fix last week. These tasks don’t carry over to this week."
                record={lastWeek}
                id={lastWeek.weekEnd}
                onProgress={data.setPastWeekProgress}
              />
            )}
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
              readOnly={!isMine}
            />
          </aside>

          <DayLog
            className="bento-log"
            members={members}
            myUid={user.uid}
            days={data.days}
            comments={data.comments}
            onComment={data.addComment}
            onDeleteComment={data.deleteComment}
          />
        </main>
      )}

      {celebration && (
        <Celebration key={celebration.id} text={celebration.text} onDone={() => setCelebration(null)} />
      )}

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
