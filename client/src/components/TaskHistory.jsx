import StatusMessage from './StatusMessage'

const ACTION_LABELS = {
  created: 'Created',
  reassigned: 'Reassigned',
  status_changed: 'Status changed',
}

function TaskHistory({ history }) {
  if (!history || history.length === 0) {
    return (
      <section className="card form-card">
        <h2>History timeline</h2>
        <StatusMessage message="No history recorded yet." />
      </section>
    )
  }

  return (
    <section className="card form-card">
      <h2>History timeline</h2>
      <ol className="timeline">
        {history.map((entry, index) => (
          <li
            key={`${entry.action}-${entry.changedAt}-${index}`}
            className="timeline-item"
          >
            <div className="timeline-heading">
              <strong>{ACTION_LABELS[entry.action] || entry.action}</strong>
              <span className="project-meta">
                {new Date(entry.changedAt).toLocaleString()}
              </span>
            </div>

            {entry.fromStatus && entry.toStatus && (
              <p className="timeline-transition">
                {entry.fromStatus} → {entry.toStatus}
              </p>
            )}

            {entry.reason ? (
              <p className="timeline-reason">Reason: {entry.reason}</p>
            ) : (
              entry.note && <p className="project-description">{entry.note}</p>
            )}

            {entry.changedBy?.name && (
              <p className="project-meta">
                By {entry.changedBy.name}
                {entry.changedBy.role ? ` (${entry.changedBy.role})` : ''}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

export default TaskHistory
