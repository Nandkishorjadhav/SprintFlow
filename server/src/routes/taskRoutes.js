const express = require('express')
const {create,list,getDetails,reassign,changeStatus,} = require('../controllers/taskController')
const { requireAuth, requireRole } = require('../middleware/authMiddleware')
const { validateBody } = require('../middleware/validateRequest')
const {createTaskSchema, reassignTaskSchema, changeTaskStatusSchema,} = require('../validators/taskValidator')
const { ROLES } = require('../utils/constants')

const taskRouter = express.Router()

taskRouter.use(requireAuth)
taskRouter.get('/', list)
taskRouter.get('/:taskId', getDetails)
taskRouter.post('/', requireRole(ROLES.MANAGER), validateBody(createTaskSchema), create)
taskRouter.patch('/:taskId/assign', requireRole(ROLES.MANAGER), validateBody(reassignTaskSchema),reassign,)
taskRouter.patch('/:taskId/status',validateBody(changeTaskStatusSchema),changeStatus,)

module.exports = { taskRouter }