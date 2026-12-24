function TaskFilters({
  projects,
  selectedProject,
  selectedStatus,
  isMyTurnOnly,
  showMyTurnFilter,
  onProjectChange,
  onStatusChange,
  onMyTurnChange,
  onClearFilters,
}) {
  const hasActiveFilters = Boolean(selectedProject || selectedStatus || isMyTurnOnly)

  return (
    <section className="card filters-card">
      <div className="filters-grid">
        <label className="form-field">
          <span>Project</span>
          <select
            value={selectedProject}
            onChange={(event) => onProjectChange(event.target.value)}
          >
            <option value="">All projects</option>
            {projects.map((projectOption) => (
              <option key={projectOption.id} value={projectOption.id}>
                {projectOption.name}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>Status</span>
          <select
            value={selectedStatus}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Testing">Testing</option>
            <option value="Done">Done</option>
          </select>
        </label>
      </div>

      <div className="filters-actions">
        {showMyTurnFilter && (
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={isMyTurnOnly}
              onChange={(event) => onMyTurnChange(event.target.checked)}
            />
            <span>My turn only</span>
          </label>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            className="button-secondary"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  )
}

export default TaskFilters
