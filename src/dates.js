export function toLocalISO(date) {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function todayLocalISO() {
  return toLocalISO(new Date());
}

export function tomorrowLocalISO() {
  return toLocalISO(addDays(new Date(), 1));
}

export function formatShortDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

// Week runs Monday–Sunday: daily tasks are due the day they are
// created, weekly tasks on the Sunday that ends that week.
export function dueDateFor(board, date) {
  if (board === 'daily') return toLocalISO(date);
  const end = new Date(date);
  end.setDate(end.getDate() + ((7 - end.getDay()) % 7));
  return toLocalISO(end);
}

export function nextPeriodDueDateFor(board) {
  return dueDateFor(board, addDays(new Date(), board === 'daily' ? 1 : 7));
}
