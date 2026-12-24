const taskService = require('../services/taskService')

async function create(req, res) {
  const createdTask = await taskService.createTask(req.body, req.user.id)
  res.status(201).json({ task: createdTask })
}

async function list(req, res) {
  const result = await taskService.listTasks(req.query, req.user)
  res.status(200).json(result)
}

async function getDetails(req, res) {
  const task = await taskService.getTaskById(req.params.taskId)
  res.status(200).json({ task })
}

async function reassign(req, res) {
  const updatedTask = await taskService.reassignTask(
    req.params.taskId,
    req.body,
    req.user.id,
  )
  res.status(200).json({ task: updatedTask })
}

async function changeStatus(req, res) {
  const updatedTask = await taskService.changeTaskStatus(
    req.params.taskId,
    req.body,
    req.user,
  )
  res.status(200).json({ task: updatedTask })
}

module.exports = { create, list, getDetails, reassign, changeStatus }
