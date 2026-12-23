import { Link } from 'react-router-dom'

function TaskCard({ task }) {
  return (
    <li className="card task-card">
      <div className="task-card-header">
        <Link to={`/tasks/${task.id}`} className="task-title-link">
          {task.title}
        </Link>
        <div className="badge-row">
          <span className="status-badge">{task.status}</span>
          <span className="priority-badge">{task.priority}</span>
        </div>
      </div>

      <div className="task-card-meta">
        <span>Project: {task.project?.name || 'Unknown'}</span>
        <span>Developer: {task.developer?.name || 'Unassigned'}</span>
        <span>Tester: {task.tester?.name || 'Unassigned'}</span>
      </div>
    </li>
  )
}

export default TaskCard
