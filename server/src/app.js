const express = require('express')
const cors = require('cors')
const { healthRouter } = require('./routes/healthRoutes')
const { authRouter } = require('./routes/authRoutes')
const { projectRouter } = require('./routes/projectRoutes')
const { userRouter } = require('./routes/userRoutes')
const { taskRouter } = require('./routes/taskRoutes')
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler')

function createApp() {
  const app = express()
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'

  app.use(cors({ origin: clientUrl }))
  app.use(express.json())

  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/projects', projectRouter)
  app.use('/api/users', userRouter)
  app.use('/api/tasks', taskRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

module.exports = { createApp }
