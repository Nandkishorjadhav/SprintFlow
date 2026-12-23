const {
  registerUser,
  loginUser,
  getCurrentUser,
} = require('../services/authService')

async function register(req, res) {
  const authResult = await registerUser(req.body)
  res.status(201).json(authResult)
}

async function login(req, res) {
  const authResult = await loginUser(req.body)
  res.status(200).json(authResult)
}

async function getMe(req, res) {
  const currentUser = await getCurrentUser(req.user.id)
  res.status(200).json({ user: currentUser })
}

module.exports = { register, login, getMe }
