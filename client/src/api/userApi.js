import { requestJson } from './apiClient'

export function fetchUsers(token, role, signal) {
  const queryString = role ? `?role=${encodeURIComponent(role)}` : ''
  return requestJson(`/api/users${queryString}`, { token, signal })
}
