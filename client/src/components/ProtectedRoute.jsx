import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import StatusMessage from './StatusMessage'

function ProtectedRoute({ children }) {
  const { user, isLoading, authError, retrySession } = useAuth()

  if (isLoading) {
    return (
      <main className="page">
        <section className="card">
          <StatusMessage message="Checking your session..." />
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
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
