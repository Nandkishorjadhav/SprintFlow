const express = require('express')
const { register, login, getMe } = require('../controllers/authController')
const { requireAuth } = require('../middleware/authMiddleware')
const { validateBody } = require('../middleware/validateRequest')
const { registerSchema, loginSchema } = require('../validators/authValidator')

const authRouter = express.Router()

authRouter.post('/register', validateBody(registerSchema), register)
authRouter.post('/login', validateBody(loginSchema), login)
authRouter.get('/me', requireAuth, getMe)

module.exports = { authRouter }
