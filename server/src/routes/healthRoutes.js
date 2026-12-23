const express = require('express')
const mongoose = require('mongoose')

const healthRouter = express.Router()

healthRouter.get('/', (req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1

  res.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? 'ok' : 'degraded',
    database: isDatabaseConnected ? 'connected' : 'disconnected',
  })
})

module.exports = { healthRouter }
