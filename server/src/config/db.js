const os = require('os')
const mongoose = require('mongoose')

async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.')
  }

  await mongoose.connect(mongoUri, {
    runtimeAdapters: { os },
  })
  return mongoose.connection
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return
  }

  await mongoose.disconnect()
}

module.exports = { connectDatabase, disconnectDatabase }
