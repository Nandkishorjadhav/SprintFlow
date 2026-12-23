const jwt = require('jsonwebtoken')
const { User } = require('../models/User')
const { getJwtSecret, formatUser } = require('../services/authService')
const { AppError } = require('../utils/AppError')

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required.', 401))
  }

  const token = authHeader.slice('Bearer '.length).trim()
  if (!token) {
    return next(new AppError('Authentication token is required.', 401))
  }

  let decodedToken
  try {
    decodedToken = jwt.verify(token, getJwtSecret())
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid or expired token.', 401))
    }
    return next(error)
  }

  const authenticatedUser = await User.findById(decodedToken.userId)
  if (!authenticatedUser) {
    return next(new AppError('Authentication token is no longer valid.', 401))
  }

  req.user = formatUser(authenticatedUser)
  return next()
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401))
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403),
      )
    }

    return next()
  }
}

module.exports = { requireAuth, requireRole }
