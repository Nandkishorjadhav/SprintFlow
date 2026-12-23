const express = require('express')
const { create, list } = require('../controllers/projectController')
const { requireAuth, requireRole } = require('../middleware/authMiddleware')
const { validateBody } = require('../middleware/validateRequest')
const { createProjectSchema } = require('../validators/projectValidator')
const { ROLES } = require('../utils/constants')

const projectRouter = express.Router()

projectRouter.use(requireAuth)
projectRouter.get('/', list)
projectRouter.post(
  '/',
  requireRole(ROLES.MANAGER),
  validateBody(createProjectSchema),
  create,
)

module.exports = { projectRouter }
