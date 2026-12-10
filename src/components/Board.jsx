import Column from './Column.jsx';

const COLUMNS = [
  { status: 'todo', label: 'To-do' },
  { status: 'inprogress', label: 'In Progress' },
  { status: 'completed', label: 'Completed' },
];

export default function Board({ tasks, onMove, onEdit, onDelete, onProgress, readOnly }) {
  return (
    <div className="board">
      {COLUMNS.map((col) => (
        <Column
          key={col.status}
          status={col.status}
          label={col.label}
          tasks={tasks.filter((t) => t.status === col.status)}
          onMove={onMove}
          onEdit={onEdit}
          onDelete={onDelete}
          onProgress={onProgress}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}
