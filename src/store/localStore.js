import { LEGACY_META_KEY, LEGACY_TASKS_KEY, readJSON } from '../storage.js';

// Browser-only store. Solo mode keeps using the original task keys.
// Demo mode (?demo) adds a second pretend user on the same device so the
// buddy features can be tried before Firebase is set up.
export function createLocalStore({ demo }) {
  const prefix = demo ? 'kanban.demo' : 'kanban';
  const users = demo
    ? [
        { uid: 'me', name: 'Me' },
        { uid: 'buddy', name: 'Buddy' },
      ]
    : [{ uid: 'me', name: 'Me' }];

  const keys = {
    boards: `${prefix}.boards.v1`,
    days: `${prefix}.days.v1`,
    comments: `${prefix}.comments.v1`,
  };
  const listeners = { boards: new Set(), days: new Set(), comments: new Set(), user: new Set() };
  let user = users[0];

  function loadBoards() {
    const boards = readJSON(keys.boards, {});
    if (!demo) {
      const tasks = readJSON(LEGACY_TASKS_KEY, []);
      const meta = readJSON(LEGACY_META_KEY, null);
      return tasks.length || meta ? { me: { uid: 'me', name: 'Me', tasks, meta } } : {};
    }
    return boards;
  }

  const read = {
    boards: loadBoards,
    days: () => Object.values(readJSON(keys.days, {})),
    comments: () => readJSON(keys.comments, []),
  };

  function emit(kind) {
    const value = read[kind]();
    listeners[kind].forEach((cb) => cb(value));
  }

  function watch(kind, cb) {
    listeners[kind].add(cb);
    cb(read[kind]());
    return () => listeners[kind].delete(cb);
  }

  return {
    mode: demo ? 'demo' : 'solo',
    users,
    onUser(cb) {
      listeners.user.add(cb);
      cb(user);
      return () => listeners.user.delete(cb);
    },
    switchUser(uid) {
      user = users.find((u) => u.uid === uid) ?? user;
      listeners.user.forEach((cb) => cb(user));
    },
    watchBoards: (cb) => watch('boards', cb),
    watchDays: (_since, cb) => watch('days', cb),
    watchComments: (_since, cb) => watch('comments', cb),
    async saveBoard(board) {
      if (demo) {
        const boards = readJSON(keys.boards, {});
        boards[board.uid] = board;
        localStorage.setItem(keys.boards, JSON.stringify(boards));
      } else {
        localStorage.setItem(LEGACY_TASKS_KEY, JSON.stringify(board.tasks));
        localStorage.setItem(LEGACY_META_KEY, JSON.stringify(board.meta));
      }
      emit('boards');
    },
    async saveDay(day) {
      const days = readJSON(keys.days, {});
      days[`${day.uid}_${day.date}`] = day;
      localStorage.setItem(keys.days, JSON.stringify(days));
      emit('days');
    },
    async addComment(comment) {
      const all = read.comments();
      all.push({ ...comment, id: crypto.randomUUID() });
      localStorage.setItem(keys.comments, JSON.stringify(all));
      emit('comments');
    },
    async deleteComment(id) {
      localStorage.setItem(keys.comments, JSON.stringify(read.comments().filter((c) => c.id !== id)));
      emit('comments');
    },
  };
}
