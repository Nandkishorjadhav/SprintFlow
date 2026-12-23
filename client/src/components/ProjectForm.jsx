import { useState } from 'react'
import { createProject } from '../api/projectApi'
import { useAuth } from '../hooks/useAuth'
import StatusMessage from './StatusMessage'

function ProjectForm({ onProjectCreated }) {
  const { token } = useAuth()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await createProject({ name, description }, token)
      setName('')
      setDescription('')
      onProjectCreated(response.project)
    } catch (error) {
      setErrorMessage(error.message || 'Could not create project.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="card form-card">
      <h2>Create project</h2>

      {errorMessage && <StatusMessage message={errorMessage} isError />}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>Project name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
          />
        </label>

        <label className="form-field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={500}
          />
        </label>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating...' : 'Create project'}
        </button>
      </form>
    </section>
  )
}

export default ProjectForm
