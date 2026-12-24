const mongoose = require('mongoose')
const { Task } = require('../models/Task')
const { Project } = require('../models/Project')
const { User } = require('../models/User')
const {
  ROLES,
  TASK_STATUSES,
  ALL_TASK_STATUSES,
} = require('../utils/constants')
const { checkTaskTransition } = require('../utils/taskTransitions')
const { AppError } = require('../utils/AppError')

const TASK_POPULATE_FIELDS = [
  { path: 'project', select: 'name' },
  { path: 'developer', select: 'name email role' },
  { path: 'tester', select: 'name email role' },
  { path: 'createdBy', select: 'name email role' },
  { path: 'history.changedBy', select: 'name email role' },
]

function assertValidObjectId(id, label) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} ID.`, 400)
  }
}

function formatUserRef(user) {
  if (!user || typeof user !== 'object' || !user._id) {
    return null
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

function formatProjectRef(project) {
  if (!project || typeof project !== 'object' || !project._id) {
    return null
  }

  return {
    id: project._id.toString(),
    name: project.name,
  }
}

function formatTask(task) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    project: formatProjectRef(task.project),
    priority: task.priority,
    developer: formatUserRef(task.developer),
    tester: formatUserRef(task.tester),
    status: task.status,
    createdBy: formatUserRef(task.createdBy),
    history: task.history.map((entry) => ({
      action: entry.action,
      fromStatus: entry.fromStatus || '',
      toStatus: entry.toStatus || '',
      reason: entry.reason || '',
      note: entry.note,
      changedBy: formatUserRef(entry.changedBy),
      changedAt: entry.changedAt,
    })),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }
}

async function assertProjectExists(projectId) {
  assertValidObjectId(projectId, 'project')

  const project = await Project.findById(projectId)
  if (!project) {
    throw new AppError('Project not found.', 404)
  }

  return project
}

async function assertUserHasRole(userId, expectedRole) {
  assertValidObjectId(userId, expectedRole)

  const user = await User.findById(userId)
  if (!user) {
    throw new AppError(`Assigned ${expectedRole} was not found.`, 404)
  }

  if (user.role !== expectedRole) {
    throw new AppError(`Assigned ${expectedRole} must have the ${expectedRole} role.`, 400)
  }

  return user
}

async function loadFormattedTask(taskId) {
  assertValidObjectId(taskId, 'task')

  const task = await Task.findById(taskId).populate(TASK_POPULATE_FIELDS)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  return formatTask(task)
}

async function createTask(
  { title, description, project, priority, developer, tester },
  managerId,
) {
  await assertProjectExists(project)
  const assignedDeveloper = await assertUserHasRole(developer, ROLES.DEVELOPER)
  const assignedTester = await assertUserHasRole(tester, ROLES.TESTER)

  const createdTask = await Task.create({
    title,
    description,
    project,
    priority,
    developer: assignedDeveloper._id,
    tester: assignedTester._id,
    status: TASK_STATUSES.TODO,
    createdBy: managerId,
    history: [
      {
        action: 'created',
        note: `Assigned to developer ${assignedDeveloper.name} and tester ${assignedTester.name}.`,
        changedBy: managerId,
      },
    ],
  })

  return loadFormattedTask(createdTask._id)
}

function parsePositiveInteger(rawValue, fallback, label, max) {
  if (rawValue === undefined || rawValue === '') {
    return fallback
  }

  const parsedValue = Number(rawValue)
  if (!Number.isInteger(parsedValue) || parsedValue < 1 || (max && parsedValue > max)) {
    throw new AppError(`Invalid ${label} parameter.`, 400)
  }

  return parsedValue
}

function buildTaskFilter({ project, status, myTurn }, actor) {
  const filter = {}

  if (project) {
    assertValidObjectId(project, 'project')
    filter.project = project
  }

  if (status) {
    if (!ALL_TASK_STATUSES.includes(status)) {
      throw new AppError('Invalid status filter.', 400)
    }
    filter.status = status
  }

  if (myTurn === 'true') {
    if (actor.role === ROLES.DEVELOPER) {
      filter.developer = actor.id
      const developerTurnStatuses = [TASK_STATUSES.TODO, TASK_STATUSES.IN_PROGRESS]
      if (filter.status && !developerTurnStatuses.includes(filter.status)) {
        return null
      }
      if (!filter.status) {
        filter.status = { $in: developerTurnStatuses }
      }
    } else if (actor.role === ROLES.TESTER) {
      filter.tester = actor.id
      if (filter.status && filter.status !== TASK_STATUSES.TESTING) {
        return null
      }
      filter.status = TASK_STATUSES.TESTING
    } else {
      return null
    }
  }

  return filter
}

async function listTasks(query = {}, actor = null) {
  const page = parsePositiveInteger(query.page, 1, 'page')
  const limit = parsePositiveInteger(query.limit, 10, 'limit', 50)
  const filter = buildTaskFilter(query, actor || {})

  if (filter === null) {
    return {
      tasks: [],
      pagination: {
        page,
        limit,
        totalTasks: 0,
        totalPages: 0,
      },
    }
  }

  const skip = (page - 1) * limit
  const [totalTasks, tasks] = await Promise.all([
    Task.countDocuments(filter),
    Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(TASK_POPULATE_FIELDS),
  ])

  return {
    tasks: tasks.map(formatTask),
    pagination: {
      page,
      limit,
      totalTasks,
      totalPages: Math.ceil(totalTasks / limit),
    },
  }
}

async function getTaskById(taskId) {
  return loadFormattedTask(taskId)
}

async function reassignTask(taskId, { developer, tester }, managerId) {
  assertValidObjectId(taskId, 'task')

  const task = await Task.findById(taskId)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  const changes = []

  if (developer && developer !== task.developer.toString()) {
    const nextDeveloper = await assertUserHasRole(developer, ROLES.DEVELOPER)
    task.developer = nextDeveloper._id
    changes.push(`developer to ${nextDeveloper.name}`)
  } else if (developer) {
    await assertUserHasRole(developer, ROLES.DEVELOPER)
  }

  if (tester && tester !== task.tester.toString()) {
    const nextTester = await assertUserHasRole(tester, ROLES.TESTER)
    task.tester = nextTester._id
    changes.push(`tester to ${nextTester.name}`)
  } else if (tester) {
    await assertUserHasRole(tester, ROLES.TESTER)
  }

  if (changes.length === 0) {
    throw new AppError('Task is already assigned to those users.', 400)
  }

  task.history.push({
    action: 'reassigned',
    note: `Reassigned ${changes.join(' and ')}.`,
    changedBy: managerId,
  })

  await task.save()
  return loadFormattedTask(task._id)
}

async function changeTaskStatus(
  taskId,
  { status: nextStatus, expectedStatus, reason },
  actor,
) {
  assertValidObjectId(taskId, 'task')

  const task = await Task.findById(taskId)
  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  if (expectedStatus && task.status !== expectedStatus) {
    throw new AppError('Task status has changed. Refresh and try again.', 409)
  }

  const transition = checkTaskTransition({
    currentStatus: task.status,
    nextStatus,
    assignedDeveloperId: task.developer.toString(),
    assignedTesterId: task.tester.toString(),
    actorId: actor.id,
    actorRole: actor.role,
    reason,
  })

  if (!transition.allowed) {
    throw new AppError(transition.message, transition.statusCode)
  }

  const note = transition.reason
    ? `Moved from ${task.status} to ${nextStatus}. Reason: ${transition.reason}`
    : `Moved from ${task.status} to ${nextStatus}.`

  const updatedTask = await Task.findOneAndUpdate(
    { _id: taskId, status: task.status },
    {
      $set: { status: nextStatus },
      $push: {
        history: {
          action: 'status_changed',
          fromStatus: task.status,
          toStatus: nextStatus,
          reason: transition.reason,
          note,
          changedBy: actor.id,
          changedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' },
  ).populate(TASK_POPULATE_FIELDS)

  if (!updatedTask) {
    throw new AppError('Task status has changed. Refresh and try again.', 409)
  }

  return formatTask(updatedTask)
}

module.exports = {
  createTask,
  listTasks,
  getTaskById,
  reassignTask,
  changeTaskStatus,
  formatTask,
  TASK_POPULATE_FIELDS,
}
