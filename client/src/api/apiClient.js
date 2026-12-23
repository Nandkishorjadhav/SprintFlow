const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function requestJson(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  const responseBody = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(
      responseBody?.message || `Server returned status ${response.status}`,
    )
    error.status = response.status
    throw error
  }

  return responseBody
}
