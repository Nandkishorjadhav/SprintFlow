import { requestJson } from './apiClient'

export function fetchProjects(token, signal) {
  return requestJson('/api/projects', { token, signal })
}

export function createProject(projectInput, token) {
  return requestJson('/api/projects', {
    method: 'POST',
    body: projectInput,
    token,
  })
}
