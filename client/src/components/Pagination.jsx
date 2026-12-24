function Pagination({ page, totalPages, totalTasks, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return null
  }

  return (
    <nav className="pagination" aria-label="Task pagination">
      <button
        type="button"
        className="button-secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>

      <span className="project-meta">
        Page {page} of {totalPages} ({totalTasks} tasks)
      </span>

      <button
        type="button"
        className="button-secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </nav>
  )
}

export default Pagination
