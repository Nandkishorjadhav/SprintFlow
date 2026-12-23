const { User } = require('../models/User')
const { formatUser } = require('./authService')

async function listUsers(role) {
  const filter = role ? { role } : {}
  const users = await User.find(filter).sort({ name: 1 })
  return users.map(formatUser)
}

module.exports = { listUsers }
