function StatusMessage({ message, isError = false, actionLabel, onAction }) {
  return (
    <div className="state-block">
      <p className={isError ? 'error-text' : 'status-text'}>{message}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default StatusMessage
