import { useState } from 'react'
import { changeTaskStatus } from '../api/taskApi'
import { useAuth } from '../hooks/useAuth'
import SendBackForm from './SendBackForm'
import StatusMessage from './StatusMessage'

function TaskStatusActions({ task, onTaskUpdated }) {
  const { user, token } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [showSendBackForm, setShowSendBackForm] = useState(false)

  const isAssignedDeveloper =
    user?.role === 'developer' && task.developer?.id === user?.id
  const isAssignedTester =
    user?.role === 'tester' && task.tester?.id === user?.id

  async function handleStatusChange(nextStatus, reason) {
    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await changeTaskStatus(
        task.id,
        {
          status: nextStatus,
          expectedStatus: task.status,
          reason,
        },
        token,
      )
      setShowSendBackForm(false)
      onTaskUpdated(response.task)
    } catch (error) {
      setErrorMessage(error.message || 'Could not update task status.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (task.status === 'Done') {
    return (
      <section className="card form-card">
        <h2>Status actions</h2>
        <StatusMessage message="This task is Done. No further status changes are allowed." />
      </section>
    )
  }

  const canStartWork = task.status === 'To Do' && isAssignedDeveloper
  const canSendToTesting = task.status === 'In Progress' && isAssignedDeveloper
  const canReviewTask = task.status === 'Testing' && isAssignedTester

  if (!canStartWork && !canSendToTesting && !canReviewTask) {
    return (
      <section className="card form-card">
        <h2>Status actions</h2>
        <StatusMessage message="No status actions are available for your account on this task." />
      </section>
    )
  }

  return (
    <section className="card form-card">
      <h2>Status actions</h2>

      {errorMessage && <StatusMessage message={errorMessage} isError />}

      {canStartWork && (
        <div className="button-row">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleStatusChange('In Progress')}
          >
            {isSubmitting ? 'Updating...' : 'Start work'}
          </button>
        </div>
      )}

      {canSendToTesting && (
        <div className="button-row">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleStatusChange('Testing')}
          >
            {isSubmitting ? 'Updating...' : 'Send to testing'}
          </button>
        </div>
      )}

      {canReviewTask && (
        <>
          <div className="button-row">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleStatusChange('Done')}
            >
              {isSubmitting ? 'Updating...' : 'Approve (Done)'}
            </button>
            {!showSendBackForm && (
              <button
                type="button"
                className="button-secondary"
                disabled={isSubmitting}
                onClick={() => {
                  setErrorMessage('')
                  setShowSendBackForm(true)
                }}
              >
                Send back
              </button>
            )}
          </div>

          {showSendBackForm && (
            <SendBackForm
              isSubmitting={isSubmitting}
              onSubmit={(reason) => handleStatusChange('In Progress', reason)}
              onCancel={() => {
                setErrorMessage('')
                setShowSendBackForm(false)
              }}
            />
          )}
        </>
      )}
    </section>
  )
}

export default TaskStatusActions
