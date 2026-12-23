const userService = require('../services/userService')
const { ALL_ROLES } = require('../utils/constants')
const { AppError } = require('../utils/AppError')

async function list(req, res) {
  const requestedRole = req.query.role

  if (requestedRole && !ALL_ROLES.includes(requestedRole)) {
    throw new AppError('Invalid role filter.', 400)
  }

  const users = await userService.listUsers(requestedRole)
  res.status(200).json({ users })
}

module.exports = { list }
