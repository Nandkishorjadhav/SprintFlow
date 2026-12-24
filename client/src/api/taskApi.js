import { requestJson } from './apiClient'

export function fetchTasks(token, filters = {}, signal) {
  const params = new URLSearchParams()

  if (filters.project) {
    params.set('project', filters.project)
  }
  if (filters.status) {
    params.set('status', filters.status)
  }
  if (filters.myTurn) {
    params.set('myTurn', 'true')
  }
  if (filters.page) {
    params.set('page', String(filters.page))
  }
  if (filters.limit) {
    params.set('limit', String(filters.limit))
  }

  const queryString = params.toString()
  const path = queryString ? `/api/tasks?${queryString}` : '/api/tasks'
  return requestJson(path, { token, signal })
}

export function fetchTaskById(taskId, token, signal) {
  return requestJson(`/api/tasks/${encodeURIComponent(taskId)}`, { token, signal })
}

export function createTask(taskInput, token) {
  return requestJson('/api/tasks', {
    method: 'POST',
    body: taskInput,
    token,
  })
}

export function reassignTask(taskId, assignment, token) {
  return requestJson(`/api/tasks/${encodeURIComponent(taskId)}/assign`, {
    method: 'PATCH',
    body: assignment,
    token,
  })
}

export function changeTaskStatus(taskId, statusUpdate, token) {
  return requestJson(`/api/tasks/${encodeURIComponent(taskId)}/status`, {
    method: 'PATCH',
    body: statusUpdate,
    token,
  })
}
