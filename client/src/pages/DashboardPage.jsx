import { useAuth } from '../hooks/useAuth'
import HealthStatusCard from '../components/HealthStatusCard'
import StatusMessage from '../components/StatusMessage'

function DashboardPage() {
  const { user, isLoading, authError, retrySession } = useAuth()

  if (isLoading) {
    return (
      <main className="page">
        <section className="card">
          <StatusMessage message="Loading your dashboard..." />
        </section>
      </main>
    )
  }

  if (authError) {
    return (
      <main className="page">
        <section className="card">
          <StatusMessage
            message={authError}
            isError
            actionLabel="Retry"
            onAction={retrySession}
          />
        </section>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="page">
        <section className="card">
          <StatusMessage message="No signed-in user found." />
        </section>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>Welcome, {user.name}</h1>
        <p className="subtitle">Signed in as {user.role}</p>
      </header>

      <section className="card">
        <dl className="health-details">
          <div className="health-row">
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div className="health-row">
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="health-row">
            <dt>Role</dt>
            <dd>{user.role}</dd>
          </div>
        </dl>
      </section>

      <HealthStatusCard />
    </main>
  )
}

export default DashboardPage
