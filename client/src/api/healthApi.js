const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5173'

export async function fetchHealthStatus(signal) {
  const response = await fetch(`${API_BASE_URL}/api/health`, { signal })
  const healthBody = await response.json().catch(() => null)

  if (!response.ok) {
    const errorMessage =
      healthBody?.message || `Server returned status ${response.status}`
    throw new Error(errorMessage)
  }

  return healthBody
}
