import { useHealthStatus } from '../hooks/useHealthStatus'
import StatusMessage from './StatusMessage'

function HealthStatusCard() {
  const { healthReport, isLoading, errorMessage, checkHealth } =
    useHealthStatus()

  if (isLoading) {
    return (
      <section className="card" aria-live="polite">
        <StatusMessage message="Checking server status..." />
      </section>
    )
  }

  if (errorMessage) {
    return (
      <section className="card" aria-live="polite">
        <StatusMessage
          message={errorMessage}
          isError
          actionLabel="Retry"
          onAction={checkHealth}
        />
      </section>
    )
  }

  if (!healthReport) {
    return (
      <section className="card" aria-live="polite">
        <StatusMessage
          message="No health response received yet."
          actionLabel="Check now"
          onAction={checkHealth}
        />
      </section>
    )
  }

  return (
    <section className="card" aria-live="polite">
      <div className="state-block">
        <dl className="health-details">
          <div className="health-row">
            <dt>API status</dt>
            <dd>{healthReport.status}</dd>
          </div>
          <div className="health-row">
            <dt>Database</dt>
            <dd>{healthReport.database}</dd>
          </div>
        </dl>
        <button type="button" onClick={checkHealth}>
          Refresh
        </button>
      </div>
    </section>
  )
}

export default HealthStatusCard
