const { ROLES, TASK_STATUSES } = require('./constants')

const ALLOWED_TRANSITIONS = [
  {
    from: TASK_STATUSES.TODO,
    to: TASK_STATUSES.IN_PROGRESS,
    requiredRole: ROLES.DEVELOPER,
    requiresReason: false,
  },
  {
    from: TASK_STATUSES.IN_PROGRESS,
    to: TASK_STATUSES.TESTING,
    requiredRole: ROLES.DEVELOPER,
    requiresReason: false,
  },
  {
    from: TASK_STATUSES.TESTING,
    to: TASK_STATUSES.DONE,
    requiredRole: ROLES.TESTER,
    requiresReason: false,
  },
  {
    from: TASK_STATUSES.TESTING,
    to: TASK_STATUSES.IN_PROGRESS,
    requiredRole: ROLES.TESTER,
    requiresReason: true,
  },
]

function checkTaskTransition({
  currentStatus,
  nextStatus,
  assignedDeveloperId,
  assignedTesterId,
  actorId,
  actorRole,
  reason = '',
}) {
  if (currentStatus === TASK_STATUSES.DONE) {
    return {
      allowed: false,
      statusCode: 400,
      message: 'Done is final and cannot be changed.',
    }
  }

  const rule = ALLOWED_TRANSITIONS.find(
    (entry) => entry.from === currentStatus && entry.to === nextStatus,
  )

  if (!rule) {
    return {
      allowed: false,
      statusCode: 400,
      message: `Cannot move task from ${currentStatus} to ${nextStatus}.`,
    }
  }

  const requiredAssigneeId =
    rule.requiredRole === ROLES.DEVELOPER ? assignedDeveloperId : assignedTesterId

  if (actorRole !== rule.requiredRole || actorId !== requiredAssigneeId) {
    return {
      allowed: false,
      statusCode: 403,
      message: `Only the assigned ${rule.requiredRole} can move this task from ${currentStatus} to ${nextStatus}.`,
    }
  }

  const trimmedReason = typeof reason === 'string' ? reason.trim() : ''

  if (rule.requiresReason && !trimmedReason) {
    return {
      allowed: false,
      statusCode: 400,
      message: 'A reason is required when sending a task back to In Progress.',
    }
  }

  return {
    allowed: true,
    reason: rule.requiresReason ? trimmedReason : '',
  }
}

module.exports = { checkTaskTransition }
