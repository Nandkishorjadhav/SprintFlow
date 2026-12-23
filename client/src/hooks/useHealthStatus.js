import { useEffect, useState } from 'react'
import { fetchHealthStatus } from '../api/healthApi'

export function useHealthStatus() {
  const [healthReport, setHealthReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [checkCount, setCheckCount] = useState(0)

  useEffect(() => {
    const abortController = new AbortController()

    fetchHealthStatus(abortController.signal)
      .then((nextHealthReport) => {
        setHealthReport(nextHealthReport)
        setErrorMessage('')
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }
        setHealthReport(null)
        setErrorMessage(error.message || 'Could not reach the server.')
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [checkCount])

  function checkHealth() {
    setIsLoading(true)
    setErrorMessage('')
    setCheckCount((previousCount) => previousCount + 1)
  }

  return {
    healthReport,
    isLoading,
    errorMessage,
    checkHealth,
  }
}
