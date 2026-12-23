const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { User } = require('../models/User')
const { REGISTERABLE_ROLES } = require('../utils/constants')
const { AppError } = require('../utils/AppError')
require("dotenv").config()

const SALT_ROUNDS = 10

function getJwtSecret() {
  const jwtSecret = process.env.JWT_SECRET

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required to sign and verify tokens.')
  }

  return jwtSecret
}

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

function createAuthToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  )
}

async function registerUser({ name, email, password, role }) {
  if (!REGISTERABLE_ROLES.includes(role)) {
    throw new AppError('Only developer or tester accounts can register.', 403)
  }

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    throw new AppError('Email is already registered.', 409)
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

  try {
    const createdUser = await User.create({
      name,
      email,
      passwordHash,
      role,
    })

    return {
      token: createAuthToken(createdUser),
      user: formatUser(createdUser),
    }
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email is already registered.', 409)
    }
    throw error
  }
}

async function loginUser({ email, password }) {
  const existingUser = await User.findOne({ email }).select('+passwordHash')
  if (!existingUser) {
    throw new AppError('Invalid email or password.', 401)
  }

  const isPasswordValid = await bcrypt.compare(password, existingUser.passwordHash)
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401)
  }

  return {
    token: createAuthToken(existingUser),
    user: formatUser(existingUser),
  }
}

async function getCurrentUser(userId) {
  const currentUser = await User.findById(userId)
  if (!currentUser) {
    throw new AppError('User not found.', 404)
  }

  return formatUser(currentUser)
}

module.exports = {
  getJwtSecret,
  formatUser,
  registerUser,
  loginUser,
  getCurrentUser,
}
