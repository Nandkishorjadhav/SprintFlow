const ROLES = {
  MANAGER: 'manager',
  DEVELOPER: 'developer',
  TESTER: 'tester',
}

const ALL_ROLES = Object.values(ROLES)
const REGISTERABLE_ROLES = [ROLES.DEVELOPER, ROLES.TESTER]

const TASK_STATUSES = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  TESTING: 'Testing',
  DONE: 'Done',
}

const ALL_TASK_STATUSES = Object.values(TASK_STATUSES)

const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
}

const ALL_TASK_PRIORITIES = Object.values(TASK_PRIORITIES)

module.exports = {
  ROLES,
  ALL_ROLES,
  REGISTERABLE_ROLES,
  TASK_STATUSES,
  ALL_TASK_STATUSES,
  TASK_PRIORITIES,
  ALL_TASK_PRIORITIES,
}
