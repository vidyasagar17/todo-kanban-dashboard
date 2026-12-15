import { useLayoutEffect, useRef, useState } from 'react';
import { addDays, toLocalISO, todayLocalISO } from '../dates.js';

export const SERIES_COLORS = ['var(--accent)', 'var(--green)', 'var(--amber)'];

// The last `span` dates ending today, oldest first.
export function lastDates(span) {
  const today = new Date(`${todayLocalISO()}T00:00:00`);
  return Array.from({ length: span }, (_, i) => toLocalISO(addDays(today, i - (span - 1))));
}

export function dayMap(days, uid) {
  return new Map(days.filter((d) => d.uid === uid).map((d) => [d.date, d]));
}

// Smallest multiple of 4 that fits every value, so 4 axis steps stay whole numbers.
export function niceMax(values, min = 4) {
  const top = Math.max(min, ...values.filter((v) => v != null));
  return Math.ceil(top / 4) * 4;
}

// Done / total per group over the last `span` finished days (today is still
// in progress, so it's left out). `keyOf(item)` returns a group key, or null
// when the item predates the field being recorded.
export function breakdown(days, uid, span, keyOf, groups) {
  const todayISO = todayLocalISO();
  const since = lastDates(span)[0];
  const acc = Object.fromEntries(groups.map((g) => [g.key, { label: g.label, done: 0, total: 0 }]));
  let tracked = false;
  for (const d of days) {
    if (d.uid !== uid || d.date < since || d.date >= todayISO) continue;
    for (const item of d.items ?? []) {
      const bucket = acc[keyOf(item)];
      if (!bucket) continue;
      tracked = true;
      bucket.total += 1;
      if (item.status === 'completed') bucket.done += 1;
    }
  }
  return { groups: Object.values(acc), tracked };
}

// Which data index is under the pointer, for hover tooltips. `toIndex` maps a
// x position in viewBox units to an index (or null). Works for mouse and touch.
export function useChartHover(viewW, toIndex) {
  const [idx, setIdx] = useState(null);
  return {
    idx,
    handlers: {
      onPointerMove(e) {
        const box = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - box.left) / box.width) * viewW;
        setIdx(toIndex(x));
      },
      onPointerLeave: () => setIdx(null),
    },
  };
}

// Tracks an element's pixel width so charts can draw at their real size
// (text stays readable on phones instead of scaling down with the SVG).
export function useMeasuredWidth(fallback = 1000) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setWidth(Math.max(280, Math.round(el.clientWidth)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}
