const request = require('supertest')
const express = require('express')
const { MongoMemoryServer } = require('mongodb-memory-server')
const { createApp } = require('../src/app')
const { connectDatabase, disconnectDatabase } = require('../src/config/db')
const { User } = require('../src/models/User')
const { requireAuth, requireRole } = require('../src/middleware/authMiddleware')
const { registerUser } = require('../src/services/authService')
const { ROLES } = require('../src/utils/constants')
const { errorHandler } = require('../src/middleware/errorHandler')

let mongoServer
let app

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-for-sprintflow'
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
  app = createApp()
})

afterEach(async () => {
  await User.deleteMany({})
})

afterAll(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('Authentication API', () => {
  test('registers a developer and returns a token without passwordHash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ADA@Example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })

    expect(response.status).toBe(201)
    expect(typeof response.body.token).toBe('string')
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: ROLES.DEVELOPER,
    })
    expect(response.body.user.passwordHash).toBeUndefined()
  })

  test('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First Dev',
      email: 'dev@example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })

    const duplicateResponse = await request(app).post('/api/auth/register').send({
      name: 'Second Dev',
      email: 'dev@example.com',
      password: 'password123',
      role: ROLES.TESTER,
    })

    expect(duplicateResponse.status).toBe(409)
    expect(duplicateResponse.body.message).toBe('Email is already registered.')
  })

  test('rejects registering as manager via API and service', async () => {
    const apiResponse = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Manager',
      email: 'manager@example.com',
      password: 'password123',
      role: ROLES.MANAGER,
    })

    expect(apiResponse.status).toBe(400)
    expect(apiResponse.body.message).toBe('Role must be developer or tester.')

    await expect(
      registerUser({
        name: 'Sneaky Manager',
        email: 'manager@example.com',
        password: 'password123',
        role: ROLES.MANAGER,
      }),
    ).rejects.toMatchObject({ statusCode: 403 })

    const managerCount = await User.countDocuments({ role: ROLES.MANAGER })
    expect(managerCount).toBe(0)
  })

  test('logs in with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'password123',
      role: ROLES.TESTER,
    })

    const successResponse = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'password123',
    })

    expect(successResponse.status).toBe(200)
    expect(typeof successResponse.body.token).toBe('string')
    expect(successResponse.body.user.role).toBe(ROLES.TESTER)
    expect(successResponse.body.user.passwordHash).toBeUndefined()

    const wrongPasswordResponse = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'wrong-password',
    })

    expect(wrongPasswordResponse.status).toBe(401)
    expect(wrongPasswordResponse.body.message).toBe('Invalid email or password.')
  })

  test('returns current user with valid token and rejects missing or invalid token', async () => {
    const missingTokenResponse = await request(app).get('/api/auth/me')
    expect(missingTokenResponse.status).toBe(401)

    const invalidTokenResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token')
    expect(invalidTokenResponse.status).toBe(401)

    const registerResponse = await request(app).post('/api/auth/register').send({
      name: 'Linus Torvalds',
      email: 'linus@example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })

    const meResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registerResponse.body.token}`)

    expect(meResponse.status).toBe(200)
    expect(meResponse.body.user).toEqual(registerResponse.body.user)
  })

  test('requireRole allows matching role and rejects other roles with 403', async () => {
    const testApp = express()
    testApp.get('/manager-only', requireAuth, requireRole(ROLES.MANAGER), (req, res) => {
      res.status(200).json({ allowed: true })
    })
    testApp.get('/developer-only', requireAuth, requireRole(ROLES.DEVELOPER), (req, res) => {
      res.status(200).json({ allowed: true })
    })
    testApp.use(errorHandler)

    const registerResponse = await request(app).post('/api/auth/register').send({
      name: 'Dev User',
      email: 'devuser@example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })

    const forbiddenResponse = await request(testApp)
      .get('/manager-only')
      .set('Authorization', `Bearer ${registerResponse.body.token}`)

    expect(forbiddenResponse.status).toBe(403)

    const allowedResponse = await request(testApp)
      .get('/developer-only')
      .set('Authorization', `Bearer ${registerResponse.body.token}`)

    expect(allowedResponse.status).toBe(200)
    expect(allowedResponse.body).toEqual({ allowed: true })
  })
})
