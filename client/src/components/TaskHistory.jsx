import StatusMessage from './StatusMessage'

function TaskHistory({ history }) {
  if (!history || history.length === 0) {
    return (
      <section className="card form-card">
        <h2>History</h2>
        <StatusMessage message="No history recorded yet." />
      </section>
    )
  }

  return (
    <section className="card form-card">
      <h2>History</h2>
      <ul className="history-list">
        {history.map((entry, index) => (
          <li key={`${entry.action}-${entry.changedAt}-${index}`} className="history-row">
            <div className="history-heading">
              <strong className="history-action">{entry.action}</strong>
              <span className="project-meta">
                {new Date(entry.changedAt).toLocaleString()}
              </span>
            </div>
            {entry.note && <p className="project-description">{entry.note}</p>}
            {entry.changedBy?.name && (
              <p className="project-meta">By {entry.changedBy.name}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default TaskHistory
