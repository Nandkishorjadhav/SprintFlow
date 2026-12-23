import { useState } from 'react'
import { createTask } from '../api/taskApi'
import { useAuth } from '../hooks/useAuth'
import StatusMessage from './StatusMessage'

function TaskForm({ projects, developers, testers, onTaskCreated }) {
  const { token } = useAuth()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [project, setProject] = useState(projects[0]?.id || '')
  const [priority, setPriority] = useState('medium')
  const [developer, setDeveloper] = useState(developers[0]?.id || '')
  const [tester, setTester] = useState(testers[0]?.id || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const selectedProject = project || projects[0]?.id || ''
  const selectedDeveloper = developer || developers[0]?.id || ''
  const selectedTester = tester || testers[0]?.id || ''

  const hasRequiredOptions =
    projects.length > 0 && developers.length > 0 && testers.length > 0

  async function handleSubmit(event) {
    event.preventDefault()
    if (!hasRequiredOptions) {
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await createTask(
        {
          title,
          description,
          project: selectedProject,
          priority,
          developer: selectedDeveloper,
          tester: selectedTester,
        },
        token,
      )
      setTitle('')
      setDescription('')
      setPriority('medium')
      onTaskCreated(response.task)
    } catch (error) {
      setErrorMessage(error.message || 'Could not create task.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="card form-card">
      <h2>Create task</h2>

      {!hasRequiredOptions && (
        <StatusMessage message="Add at least one project, one developer, and one tester before creating a task." />
      )}

      {errorMessage && <StatusMessage message={errorMessage} isError />}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>Title</span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            minLength={2}
            maxLength={120}
            disabled={!hasRequiredOptions}
          />
        </label>

        <label className="form-field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={1000}
            disabled={!hasRequiredOptions}
          />
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Project</span>
            <select
              value={selectedProject}
              onChange={(event) => setProject(event.target.value)}
              disabled={!hasRequiredOptions}
            >
              {projects.map((projectOption) => (
                <option key={projectOption.id} value={projectOption.id}>
                  {projectOption.name}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Priority</span>
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              disabled={!hasRequiredOptions}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Developer</span>
            <select
              value={selectedDeveloper}
              onChange={(event) => setDeveloper(event.target.value)}
              disabled={!hasRequiredOptions}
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
              onChange={(event) => setTester(event.target.value)}
              disabled={!hasRequiredOptions}
            >
              {testers.map((testerOption) => (
                <option key={testerOption.id} value={testerOption.id}>
                  {testerOption.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button type="submit" disabled={isSubmitting || !hasRequiredOptions}>
          {isSubmitting ? 'Creating...' : 'Create task'}
        </button>
      </form>
    </section>
  )
}

export default TaskForm
