const express = require('express')
const { create, list, getDetails, reassign } = require('../controllers/taskController')
const { requireAuth, requireRole } = require('../middleware/authMiddleware')
const { validateBody } = require('../middleware/validateRequest')
const { createTaskSchema, reassignTaskSchema } = require('../validators/taskValidator')
const { ROLES } = require('../utils/constants')

const taskRouter = express.Router()

taskRouter.use(requireAuth)
taskRouter.get('/', list)
taskRouter.get('/:taskId', getDetails)
taskRouter.post('/', requireRole(ROLES.MANAGER), validateBody(createTaskSchema), create)
taskRouter.patch(
  '/:taskId/assign',
  requireRole(ROLES.MANAGER),
  validateBody(reassignTaskSchema),
  reassign,
)

module.exports = { taskRouter }
