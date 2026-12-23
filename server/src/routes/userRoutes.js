const express = require('express')
const { list } = require('../controllers/userController')
const { requireAuth } = require('../middleware/authMiddleware')

const userRouter = express.Router()

userRouter.use(requireAuth)
userRouter.get('/', list)

module.exports = { userRouter }
