import { useEffect, useState } from 'react'
import { fetchProjects } from '../api/projectApi'
import { useAuth } from '../hooks/useAuth'
import ProjectForm from '../components/ProjectForm'
import StatusMessage from '../components/StatusMessage'

function ProjectsPage() {
  const { user, token } = useAuth()
  const [projects, setProjects] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const canCreateProject = user?.role === 'manager'

  useEffect(() => {
    const abortController = new AbortController()

    fetchProjects(token, abortController.signal)
      .then((response) => {
        setProjects(response.projects || [])
        setErrorMessage('')
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        setProjects([])
        setErrorMessage(error.message || 'Could not load projects.')
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [token, reloadCount])

  function handleRetry() {
    setIsLoading(true)
    setErrorMessage('')
    setReloadCount((previousCount) => previousCount + 1)
  }

  function handleProjectCreated(newProject) {
    setProjects((previousProjects) => [newProject, ...previousProjects])
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>Projects</h1>
        <p className="subtitle">View team projects.</p>
      </header>

      {canCreateProject && <ProjectForm onProjectCreated={handleProjectCreated} />}

      {isLoading && (
        <section className="card">
          <StatusMessage message="Loading projects..." />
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

      {!isLoading && !errorMessage && projects.length === 0 && (
        <section className="card">
          <StatusMessage
            message={
              canCreateProject
                ? 'No projects yet. Create the first one above.'
                : 'No projects yet.'
            }
          />
        </section>
      )}

      {!isLoading && !errorMessage && projects.length > 0 && (
        <ul className="project-list">
          {projects.map((project) => (
            <li key={project.id} className="card project-card">
              <h2>{project.name}</h2>
              {project.description ? (
                <p className="project-description">{project.description}</p>
              ) : (
                <p className="status-text">No description provided.</p>
              )}
              {project.createdBy?.name && (
                <p className="project-meta">Created by {project.createdBy.name}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default ProjectsPage
