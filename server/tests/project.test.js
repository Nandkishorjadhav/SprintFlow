const bcrypt = require('bcrypt')
const request = require('supertest')
const { MongoMemoryServer } = require('mongodb-memory-server')
const { createApp } = require('../src/app')
const { connectDatabase, disconnectDatabase } = require('../src/config/db')
const { User } = require('../src/models/User')
const { Project } = require('../src/models/Project')
const { ROLES } = require('../src/utils/constants')

let mongoServer
let app

async function createAndLoginUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10)
  await User.create({ name, email, passwordHash, role })

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password,
  })

  return {
    token: loginResponse.body.token,
    user: loginResponse.body.user,
  }
}

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-for-sprintflow'
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
  app = createApp()
})

afterEach(async () => {
  await Project.deleteMany({})
  await User.deleteMany({})
})

afterAll(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('Projects API', () => {
  test('allows a manager to create and list projects', async () => {
    const manager = await createAndLoginUser({
      name: 'Taylor Manager',
      email: 'manager@example.com',
      password: 'password123',
      role: ROLES.MANAGER,
    })

    const createResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        name: 'SprintFlow Web',
        description: 'Core team task board.',
      })

    expect(createResponse.status).toBe(201)
    expect(createResponse.body.project).toMatchObject({
      name: 'SprintFlow Web',
      description: 'Core team task board.',
      createdBy: {
        id: manager.user.id,
        name: 'Taylor Manager',
        email: 'manager@example.com',
      },
    })

    const listResponse = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)

    expect(listResponse.status).toBe(200)
    expect(listResponse.body.projects).toHaveLength(1)
    expect(listResponse.body.projects[0].name).toBe('SprintFlow Web')
  })

  test('returns 403 when a developer or tester tries to create a project', async () => {
    const developer = await createAndLoginUser({
      name: 'Dev One',
      email: 'dev@example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })
    const tester = await createAndLoginUser({
      name: 'Tester One',
      email: 'tester@example.com',
      password: 'password123',
      role: ROLES.TESTER,
    })

    const devResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${developer.token}`)
      .send({ name: 'Unauthorized Project' })

    const testerResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tester.token}`)
      .send({ name: 'Unauthorized Project' })

    expect(devResponse.status).toBe(403)
    expect(testerResponse.status).toBe(403)
    expect(await Project.countDocuments()).toBe(0)
  })

  test('allows a developer to list projects', async () => {
    const manager = await createAndLoginUser({
      name: 'Taylor Manager',
      email: 'manager@example.com',
      password: 'password123',
      role: ROLES.MANAGER,
    })
    const developer = await createAndLoginUser({
      name: 'Dev One',
      email: 'dev@example.com',
      password: 'password123',
      role: ROLES.DEVELOPER,
    })

    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'Shared Project' })

    const listResponse = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${developer.token}`)

    expect(listResponse.status).toBe(200)
    expect(listResponse.body.projects).toHaveLength(1)
    expect(listResponse.body.projects[0].name).toBe('Shared Project')
  })

  test('returns 400 for invalid project input and 401 without a token', async () => {
    const unauthenticatedList = await request(app).get('/api/projects')
    const unauthenticatedCreate = await request(app)
      .post('/api/projects')
      .send({ name: 'No Auth' })

    expect(unauthenticatedList.status).toBe(401)
    expect(unauthenticatedCreate.status).toBe(401)

    const manager = await createAndLoginUser({
      name: 'Taylor Manager',
      email: 'manager@example.com',
      password: 'password123',
      role: ROLES.MANAGER,
    })

    const invalidResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'A' })

    expect(invalidResponse.status).toBe(400)
  })
})
