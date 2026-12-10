import { useRef, useState } from 'react';
import TaskCard from './TaskCard.jsx';

export default function Column({ status, label, tasks, onMove, onEdit, onDelete, onProgress, readOnly }) {
  const [isOver, setIsOver] = useState(false);
  // dragenter/dragleave also fire for children; track depth so the
  // highlight only clears when the pointer truly leaves the column.
  const dragDepth = useRef(0);

  function handleDragEnter(e) {
    e.preventDefault();
    dragDepth.current += 1;
    setIsOver(true);
  }

  function handleDragLeave() {
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setIsOver(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    dragDepth.current = 0;
    setIsOver(false);
    const id = e.dataTransfer.getData('text/plain');
    if (id) onMove(id, status);
  }

  return (
    <section
      className={`column column-${status} ${isOver ? 'drag-over' : ''}`}
      onDragOver={readOnly ? undefined : (e) => e.preventDefault()}
      onDragEnter={readOnly ? undefined : handleDragEnter}
      onDragLeave={readOnly ? undefined : handleDragLeave}
      onDrop={readOnly ? undefined : handleDrop}
    >
      <header className="column-header">
        <span className="column-dot" />
        <h2>{label}</h2>
        <span className="column-count">{tasks.length}</span>
      </header>
      <div className="column-body">
        {tasks.length === 0 && <p className="column-empty">{readOnly ? 'No tasks' : 'Drop tasks here'}</p>}
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            onProgress={onProgress}
            readOnly={readOnly}
          />
        ))}
      </div>
    </section>
  );
}
