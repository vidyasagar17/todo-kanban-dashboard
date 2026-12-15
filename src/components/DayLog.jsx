import { useState } from 'react';
import { addDays, formatShortDate, toLocalISO, todayLocalISO } from '../dates.js';
import { HISTORY_DAYS } from '../useSharedData.js';

const STATUS_MARK = { completed: '✓', inprogress: '◐', todo: '○' };

function CommentForm({ placeholder, onSubmit }) {
  const [text, setText] = useState('');
  return (
    <form
      className="comment-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSubmit(text.trim());
        setText('');
      }}
    >
      <input
        value={text}
        maxLength={500}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <button type="submit" className="btn-ghost btn-sm">
        Send
      </button>
    </form>
  );
}

export default function DayLog({ members, myUid, days, comments, onComment, onDeleteComment, className = '' }) {
  const today = todayLocalISO();
  const [picked, setPicked] = useState(null); // null = follow today
  const dates = Array.from({ length: HISTORY_DAYS }, (_, i) =>
    toLocalISO(addDays(new Date(), i - (HISTORY_DAYS - 1)))
  );
  const selected = dates.includes(picked) ? picked : today;
  const dayOf = (uid, date) => days.find((d) => d.uid === uid && d.date === date);

  return (
    <section className={`day-log tile ${className}`}>
      <h2>Daily check-in</h2>

      <div className="day-strip">
        {dates.map((date) => {
          const count = comments.filter((c) => c.date === date).length;
          return (
            <button
              key={date}
              type="button"
              className={`day-chip ${date === selected ? 'active' : ''}`}
              aria-pressed={date === selected}
              onClick={() => setPicked(date)}
            >
              <strong>{date === today ? 'Today' : formatShortDate(date)}</strong>
              {members.map((m) => {
                const d = dayOf(m.uid, date);
                return (
                  <span key={m.uid} className="day-chip-row">
                    <span>{m.name}</span>
                    <span>{d?.total ? `${d.pct}%` : '–'}</span>
                  </span>
                );
              })}
              <span className="day-chip-comments">{count ? `💬 ${count}` : ' '}</span>
            </button>
          );
        })}
      </div>

      <div className="day-columns">
        {members.map((m) => {
          const day = dayOf(m.uid, selected);
          const thread = comments
            .filter((c) => c.boardUid === m.uid && c.date === selected)
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          const isMe = m.uid === myUid;
          return (
            <article key={m.uid} className="day-column">
              <h3>
                {isMe ? 'Your day' : `${m.name}’s day`}
                {day?.total > 0 && (
                  <span className="column-count">
                    {day.completed}/{day.total} done
                  </span>
                )}
              </h3>

              {day?.items.length ? (
                <ul className="day-items">
                  {day.items.map((item, i) => (
                    <li key={i} className={`day-item is-${item.status}`}>
                      <span aria-label={item.status}>{STATUS_MARK[item.status]}</span>
                      <span className="day-item-title">{item.title}</span>
                      <span>{item.progress}%</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="day-empty">No daily tasks recorded.</p>
              )}

              <ul className="comment-list">
                {thread.map((c) => (
                  <li key={c.id} className="comment">
                    <strong>{c.authorUid === myUid ? 'You' : c.authorName}</strong>
                    <span className="comment-text">{c.text}</span>
                    {c.authorUid === myUid && (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete comment"
                        onClick={() => onDeleteComment(c.id)}
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <CommentForm
                // Remount per day so a half-typed comment can't post to another date.
                key={selected}
                placeholder={isMe ? 'Add a note about your day…' : `Cheer on ${m.name}…`}
                onSubmit={(text) => onComment(m.uid, selected, text)}
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
