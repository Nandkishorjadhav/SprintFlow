import { requestJson } from './apiClient'

export function registerUser(credentials) {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: credentials,
  })
}

export function loginUser(credentials) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function fetchCurrentUser(token, signal) {
  return requestJson('/api/auth/me', { token, signal })
}
