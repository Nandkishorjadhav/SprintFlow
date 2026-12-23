import { requestJson } from './apiClient'

export function fetchHealthStatus(signal) {
  return requestJson('/api/health', { signal })
}
