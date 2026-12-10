import { useEffect, useState } from 'react';
import {
  LEGACY_META_KEY,
  LEGACY_TASKS_KEY,
  applyRollover,
  currentTasksFor,
  normalizeTasks,
  readJSON,
  summarize,
} from './storage.js';
import { addDays, toLocalISO } from './dates.js';

export const HISTORY_DAYS = 7;

// What a daily snapshot records. Used to skip writes when nothing changed.
const signature = (items) =>
  JSON.stringify(items.map((i) => [i.title, i.status, i.progress]));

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
  const uid = user?.uid;

  useEffect(() => {
    setBoards(null);
    setDays(null);
    setComments([]);
    setError(null);
    if (!uid) return;
    const stops = [
      store.watchBoards(setBoards, setError),
      store.watchDays(since, setDays, setError),
      store.watchComments(since, setComments, setError),
    ];
    return () => stops.forEach((stop) => stop());
  }, [store, uid, since]);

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

  useEffect(() => {
    if (rolled?.changed) saveMine(rolled.tasks, rolled.meta);
  });

  // Keep today's history entry in step with my daily board.
  useEffect(() => {
    if (!rolled || rolled.changed || !days) return;
    const date = rolled.meta.day;
    const tasks = currentTasksFor(rolled.tasks, 'daily');
    const items = tasks.map(({ title, status, progress }) => ({ title, status, progress }));
    const existing = days.find((d) => d.uid === uid && d.date === date);
    if (!existing && items.length === 0) return;
    if (existing && signature(existing.items) === signature(items)) return;
    const { total, completed, pct } = summarize(tasks);
    store.saveDay({ uid, date, total, completed, pct, items }).catch(setError);
  });

  // Everyone's board, rolled over for display (a buddy who hasn't opened the
  // app today shouldn't appear to have already finished today's routines).
  const members = Object.values(boards ?? {})
    .map((b) => ({
      uid: b.uid,
      name: b.name,
      tasks: applyRollover(normalizeTasks(b.tasks), b.meta).tasks,
    }))
    .sort((a, b) => (a.uid === uid ? -1 : b.uid === uid ? 1 : a.name.localeCompare(b.name)));

  return {
    ready: Boolean(rolled),
    error,
    members,
    days: days ?? [],
    comments,
    updateTasks(fn) {
      if (rolled) saveMine(fn(rolled.tasks), rolled.meta);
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
