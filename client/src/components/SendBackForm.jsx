import { useState } from 'react'
import StatusMessage from './StatusMessage'

function SendBackForm({ isSubmitting, onSubmit, onCancel }) {
  const [reason, setReason] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedReason = reason.trim()
    if (!trimmedReason) {
      setErrorMessage('Please enter a reason before sending back.')
      return
    }

    setErrorMessage('')
    await onSubmit(trimmedReason)
  }

  return (
    <form className="auth-form send-back-form" onSubmit={handleSubmit}>
      {errorMessage && <StatusMessage message={errorMessage} isError />}

      <label className="form-field">
        <span>Reason for sending back</span>
        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          maxLength={500}
          required
          disabled={isSubmitting}
        />
      </label>

      <div className="button-row">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending back...' : 'Confirm send back'}
        </button>
        <button
          type="button"
          className="button-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default SendBackForm
