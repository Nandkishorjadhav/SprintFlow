import { useEffect, useState } from 'react'
import { fetchTasks } from '../api/taskApi'
import { fetchProjects } from '../api/projectApi'
import { fetchUsers } from '../api/userApi'
import { useAuth } from '../hooks/useAuth'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import StatusMessage from '../components/StatusMessage'

function TasksPage() {
  const { user, token } = useAuth()
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [developers, setDevelopers] = useState([])
  const [testers, setTesters] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const canManageTasks = user?.role === 'manager'

  useEffect(() => {
    const abortController = new AbortController()
    const requests = [fetchTasks(token, abortController.signal)]

    if (canManageTasks) {
      requests.push(
        fetchProjects(token, abortController.signal),
        fetchUsers(token, 'developer', abortController.signal),
        fetchUsers(token, 'tester', abortController.signal),
      )
    }

    Promise.all(requests)
      .then((responses) => {
        const [taskResponse, projectResponse, developerResponse, testerResponse] =
          responses
        setTasks(taskResponse.tasks || [])
        setProjects(projectResponse?.projects || [])
        setDevelopers(developerResponse?.users || [])
        setTesters(testerResponse?.users || [])
        setErrorMessage('')
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        setTasks([])
        setErrorMessage(error.message || 'Could not load tasks.')
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [token, canManageTasks, reloadCount])

  function handleRetry() {
    setIsLoading(true)
    setErrorMessage('')
    setReloadCount((previousCount) => previousCount + 1)
  }

  function handleTaskCreated(newTask) {
    setTasks((previousTasks) => [newTask, ...previousTasks])
  }

  return (
    <main className="page page-wide">
      <header className="page-header">
        <h1>Tasks</h1>
        <p className="subtitle">View all team tasks and assignments.</p>
      </header>

      {isLoading && (
        <section className="card">
          <StatusMessage message="Loading tasks..." />
        </section>
      )}

      {!isLoading && errorMessage && (
        <section className="card">
          <StatusMessage
            message={errorMessage}
            isError
            actionLabel="Retry"
            onAction={handleRetry}
          />
        </section>
      )}

      {!isLoading && !errorMessage && (
        <>
          {canManageTasks && (
            <TaskForm
              projects={projects}
              developers={developers}
              testers={testers}
              onTaskCreated={handleTaskCreated}
            />
          )}

          {tasks.length === 0 ? (
            <section className="card">
              <StatusMessage
                message={
                  canManageTasks
                    ? 'No tasks yet. Create the first one above.'
                    : 'No tasks yet.'
                }
              />
            </section>
          ) : (
            <TaskList tasks={tasks} />
          )}
        </>
      )}
    </main>
  )
}

export default TasksPage
