import { useEffect, useState } from 'react'
import { fetchTasks } from '../api/taskApi'
import { fetchProjects } from '../api/projectApi'
import { fetchUsers } from '../api/userApi'
import { useAuth } from '../hooks/useAuth'
import TaskForm from '../components/TaskForm'
import TaskFilters from '../components/TaskFilters'
import TaskList from '../components/TaskList'
import Pagination from '../components/Pagination'
import StatusMessage from '../components/StatusMessage'

const TASKS_PER_PAGE = 5

function TasksPage() {
  const { user, token } = useAuth()
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: TASKS_PER_PAGE,
    totalTasks: 0,
    totalPages: 0,
  })
  const [projects, setProjects] = useState([])
  const [developers, setDevelopers] = useState([])
  const [testers, setTesters] = useState([])
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [isMyTurnOnly, setIsMyTurnOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const canManageTasks = user?.role === 'manager'
  const showMyTurnFilter = user?.role === 'developer' || user?.role === 'tester'
  const hasActiveFilters = Boolean(selectedProject || selectedStatus || isMyTurnOnly)

  useEffect(() => {
    const abortController = new AbortController()
    const requests = [fetchProjects(token, abortController.signal)]

    if (canManageTasks) {
      requests.push(
        fetchUsers(token, 'developer', abortController.signal),
        fetchUsers(token, 'tester', abortController.signal),
      )
    }

    Promise.all(requests)
      .then((responses) => {
        const [projectResponse, developerResponse, testerResponse] = responses
        setProjects(projectResponse?.projects || [])
        setDevelopers(developerResponse?.users || [])
        setTesters(testerResponse?.users || [])
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        setErrorMessage(error.message || 'Could not load filter options.')
      })

    return () => {
      abortController.abort()
    }
  }, [token, canManageTasks])

  useEffect(() => {
    const abortController = new AbortController()

    fetchTasks(
      token,
      {
        project: selectedProject,
        status: selectedStatus,
        myTurn: isMyTurnOnly,
        page,
        limit: TASKS_PER_PAGE,
      },
      abortController.signal,
    )
      .then((response) => {
        setTasks(response.tasks || [])
        setPagination(
          response.pagination || {
            page,
            limit: TASKS_PER_PAGE,
            totalTasks: 0,
            totalPages: 0,
          },
        )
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
  }, [token, selectedProject, selectedStatus, isMyTurnOnly, page, reloadCount])

  function reloadTasks(nextPage = page) {
    setIsLoading(true)
    setErrorMessage('')
    setPage(nextPage)
    setReloadCount((previousCount) => previousCount + 1)
  }

  function handleProjectChange(nextProject) {
    setIsLoading(true)
    setSelectedProject(nextProject)
    setPage(1)
  }

  function handleStatusChange(nextStatus) {
    setIsLoading(true)
    setSelectedStatus(nextStatus)
    setPage(1)
  }

  function handleMyTurnChange(nextValue) {
    setIsLoading(true)
    setIsMyTurnOnly(nextValue)
    setPage(1)
  }

  function handleClearFilters() {
    setIsLoading(true)
    setSelectedProject('')
    setSelectedStatus('')
    setIsMyTurnOnly(false)
    setPage(1)
  }

  function handlePageChange(nextPage) {
    setIsLoading(true)
    setPage(nextPage)
  }

  function handleTaskCreated() {
    setSelectedProject('')
    setSelectedStatus('')
    setIsMyTurnOnly(false)
    reloadTasks(1)
  }

  return (
    <main className="page page-wide">
      <header className="page-header">
        <h1>Tasks</h1>
        <p className="subtitle">View, filter, and track team tasks.</p>
      </header>

      {canManageTasks && (
        <TaskForm
          projects={projects}
          developers={developers}
          testers={testers}
          onTaskCreated={handleTaskCreated}
        />
      )}

      <TaskFilters
        projects={projects}
        selectedProject={selectedProject}
        selectedStatus={selectedStatus}
        isMyTurnOnly={isMyTurnOnly}
        showMyTurnFilter={showMyTurnFilter}
        onProjectChange={handleProjectChange}
        onStatusChange={handleStatusChange}
        onMyTurnChange={handleMyTurnChange}
        onClearFilters={handleClearFilters}
      />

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
            onAction={() => reloadTasks(page)}
          />
        </section>
      )}

      {!isLoading && !errorMessage && tasks.length === 0 && (
        <section className="card">
          <StatusMessage
            message={
              hasActiveFilters
                ? 'No tasks match your current filters.'
                : canManageTasks
                  ? 'No tasks yet. Create the first one above.'
                  : 'No tasks yet.'
            }
          />
        </section>
      )}

      {!isLoading && !errorMessage && tasks.length > 0 && (
        <>
          <TaskList tasks={tasks} />
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalTasks={pagination.totalTasks}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </main>
  )
}

export default TasksPage
