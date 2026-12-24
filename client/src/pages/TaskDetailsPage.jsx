import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchTaskById, reassignTask } from '../api/taskApi'
import { fetchUsers } from '../api/userApi'
import { useAuth } from '../hooks/useAuth'
import TaskHistory from '../components/TaskHistory'
import TaskStatusActions from '../components/TaskStatusActions'
import StatusMessage from '../components/StatusMessage'

function TaskDetailsPage() {
  const { taskId } = useParams()
  const { user, token } = useAuth()
  const [task, setTask] = useState(null)
  const [developers, setDevelopers] = useState([])
  const [testers, setTesters] = useState([])
  const [selectedDeveloper, setSelectedDeveloper] = useState('')
  const [selectedTester, setSelectedTester] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [assignError, setAssignError] = useState('')
  const [assignSuccess, setAssignSuccess] = useState('')
  const [isAssigning, setIsAssigning] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)

  const canManageTasks = user?.role === 'manager'

  useEffect(() => {
    const abortController = new AbortController()
    const requests = [fetchTaskById(taskId, token, abortController.signal)]

    if (canManageTasks) {
      requests.push(
        fetchUsers(token, 'developer', abortController.signal),
        fetchUsers(token, 'tester', abortController.signal),
      )
    }

    Promise.all(requests)
      .then((responses) => {
        const [taskResponse, developerResponse, testerResponse] = responses
        setTask(taskResponse.task)
        setSelectedDeveloper(taskResponse.task.developer?.id || '')
        setSelectedTester(taskResponse.task.tester?.id || '')
        setDevelopers(developerResponse?.users || [])
        setTesters(testerResponse?.users || [])
        setErrorMessage('')
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        setTask(null)
        setErrorMessage(error.message || 'Could not load task details.')
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [taskId, token, canManageTasks, reloadCount])

  function handleRetry() {
    setIsLoading(true)
    setErrorMessage('')
    setReloadCount((previousCount) => previousCount + 1)
  }

  async function handleReassign(event) {
    event.preventDefault()
    setIsAssigning(true)
    setAssignError('')
    setAssignSuccess('')

    try {
      const response = await reassignTask(
        taskId,
        {
          developer: selectedDeveloper,
          tester: selectedTester,
        },
        token,
      )
      setTask(response.task)
      setSelectedDeveloper(response.task.developer?.id || '')
      setSelectedTester(response.task.tester?.id || '')
      setAssignSuccess('Assignments updated.')
    } catch (error) {
      setAssignError(error.message || 'Could not update assignments.')
    } finally {
      setIsAssigning(false)
    }
  }

  if (isLoading) {
    return (
      <main className="page page-wide">
        <section className="card">
          <StatusMessage message="Loading task details..." />
        </section>
      </main>
    )
  }

  if (errorMessage) {
    return (
      <main className="page page-wide">
        <Link to="/tasks" className="nav-link">
          Back to tasks
        </Link>
        <section className="card">
          <StatusMessage
            message={errorMessage}
            isError
            actionLabel="Retry"
            onAction={handleRetry}
          />
        </section>
      </main>
    )
  }

  if (!task) {
    return (
      <main className="page page-wide">
        <Link to="/tasks" className="nav-link">
          Back to tasks
        </Link>
        <section className="card">
          <StatusMessage message="Task not found." />
        </section>
      </main>
    )
  }

  return (
    <main className="page page-wide">
      <Link to="/tasks" className="nav-link">
        Back to tasks
      </Link>

      <header className="page-header">
        <div className="task-card-header">
          <h1>{task.title}</h1>
          <div className="badge-row">
            <span className="status-badge">{task.status}</span>
            <span className="priority-badge">{task.priority}</span>
          </div>
        </div>
        <p className="subtitle">
          {task.description || 'No description provided.'}
        </p>
      </header>

      <section className="card">
        <dl className="health-details">
          <div className="health-row">
            <dt>Project</dt>
            <dd>{task.project?.name || 'Unknown'}</dd>
          </div>
          <div className="health-row">
            <dt>Developer</dt>
            <dd>{task.developer?.name || 'Unassigned'}</dd>
          </div>
          <div className="health-row">
            <dt>Tester</dt>
            <dd>{task.tester?.name || 'Unassigned'}</dd>
          </div>
          <div className="health-row">
            <dt>Created by</dt>
            <dd>{task.createdBy?.name || 'Unknown'}</dd>
          </div>
        </dl>
      </section>

      <TaskStatusActions task={task} onTaskUpdated={setTask} />

      {canManageTasks && (
        <section className="card form-card">
          <h2>Reassign task</h2>

          {assignError && <StatusMessage message={assignError} isError />}
          {assignSuccess && <StatusMessage message={assignSuccess} />}

          <form className="auth-form" onSubmit={handleReassign}>
            <div className="form-row">
              <label className="form-field">
                <span>Developer</span>
                <select
                  value={selectedDeveloper}
                  onChange={(event) => setSelectedDeveloper(event.target.value)}
                >
                  {developers.map((developerOption) => (
                    <option key={developerOption.id} value={developerOption.id}>
                      {developerOption.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Tester</span>
                <select
                  value={selectedTester}
                  onChange={(event) => setSelectedTester(event.target.value)}
                >
                  {testers.map((testerOption) => (
                    <option key={testerOption.id} value={testerOption.id}>
                      {testerOption.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button type="submit" disabled={isAssigning}>
              {isAssigning ? 'Saving...' : 'Save assignments'}
            </button>
          </form>
        </section>
      )}

      <TaskHistory history={task.history} />
    </main>
  )
}

export default TaskDetailsPage
