const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const request = require('supertest')
const { MongoMemoryServer } = require('mongodb-memory-server')
const { createApp } = require('../src/app')
const { connectDatabase, disconnectDatabase } = require('../src/config/db')
const { User } = require('../src/models/User')
const { Project } = require('../src/models/Project')
const { Task } = require('../src/models/Task')
const { ROLES, TASK_STATUSES } = require('../src/utils/constants')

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

async function seedTeamAndProject() {
  const manager = await createAndLoginUser({
    name: 'Morgan Manager',
    email: 'manager@example.com',
    password: 'password123',
    role: ROLES.MANAGER,
  })
  const firstDeveloper = await createAndLoginUser({
    name: 'Dev One',
    email: 'dev1@example.com',
    password: 'password123',
    role: ROLES.DEVELOPER,
  })
  const secondDeveloper = await createAndLoginUser({
    name: 'Dev Two',
    email: 'dev2@example.com',
    password: 'password123',
    role: ROLES.DEVELOPER,
  })
  const firstTester = await createAndLoginUser({
    name: 'Tester One',
    email: 'tester1@example.com',
    password: 'password123',
    role: ROLES.TESTER,
  })
  const secondTester = await createAndLoginUser({
    name: 'Tester Two',
    email: 'tester2@example.com',
    password: 'password123',
    role: ROLES.TESTER,
  })

  const projectResponse = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${manager.token}`)
    .send({ name: 'SprintFlow Core', description: 'Main board' })

  return {
    manager,
    firstDeveloper,
    secondDeveloper,
    firstTester,
    secondTester,
    project: projectResponse.body.project,
  }
}

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-for-sprintflow'
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
  app = createApp()
})

afterEach(async () => {
  await Task.deleteMany({})
  await Project.deleteMany({})
  await User.deleteMany({})
})

afterAll(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('Tasks and assignment API', () => {
  test('manager creates a task with initial status and history', async () => {
    const { manager, firstDeveloper, firstTester, project } =
      await seedTeamAndProject()

    const createResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Build login screen',
        description: 'Connect form to /api/auth/login.',
        project: project.id,
        priority: 'high',
        developer: firstDeveloper.user.id,
        tester: firstTester.user.id,
      })

    expect(createResponse.status).toBe(201)
    expect(createResponse.body.task).toMatchObject({
      title: 'Build login screen',
      status: TASK_STATUSES.TODO,
      priority: 'high',
      project: { id: project.id, name: 'SprintFlow Core' },
      developer: { id: firstDeveloper.user.id, name: 'Dev One' },
      tester: { id: firstTester.user.id, name: 'Tester One' },
    })
    expect(createResponse.body.task.history).toHaveLength(1)
    expect(createResponse.body.task.history[0].action).toBe('created')
  })

  test('rejects missing users and wrong roles on task creation', async () => {
    const { manager, firstDeveloper, firstTester, project } =
      await seedTeamAndProject()
    const missingUserId = new mongoose.Types.ObjectId().toString()

    const missingDeveloperResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Missing dev',
        project: project.id,
        developer: missingUserId,
        tester: firstTester.user.id,
      })
    expect(missingDeveloperResponse.status).toBe(404)

    const missingTesterResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Missing tester',
        project: project.id,
        developer: firstDeveloper.user.id,
        tester: missingUserId,
      })
    expect(missingTesterResponse.status).toBe(404)

    const wrongDeveloperRoleResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Tester as dev',
        project: project.id,
        developer: firstTester.user.id,
        tester: firstTester.user.id,
      })
    expect(wrongDeveloperRoleResponse.status).toBe(400)
    expect(wrongDeveloperRoleResponse.body.message).toBe(
      'Assigned developer must have the developer role.',
    )

    const wrongTesterRoleResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Dev as tester',
        project: project.id,
        developer: firstDeveloper.user.id,
        tester: firstDeveloper.user.id,
      })
    expect(wrongTesterRoleResponse.status).toBe(400)
    expect(wrongTesterRoleResponse.body.message).toBe(
      'Assigned tester must have the tester role.',
    )

    const managerAsDeveloperResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Manager as dev',
        project: project.id,
        developer: manager.user.id,
        tester: firstTester.user.id,
      })
    expect(managerAsDeveloperResponse.status).toBe(400)

    expect(await Task.countDocuments()).toBe(0)
  })

  test('rejects nonexistent project on task creation', async () => {
    const { manager, firstDeveloper, firstTester } = await seedTeamAndProject()
    const missingProjectId = new mongoose.Types.ObjectId().toString()

    const response = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Orphan task',
        project: missingProjectId,
        developer: firstDeveloper.user.id,
        tester: firstTester.user.id,
      })

    expect(response.status).toBe(404)
  })

  test('every logged-in user can list tasks and view details', async () => {
    const { manager, firstDeveloper, firstTester, project } =
      await seedTeamAndProject()

    const createResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Shared task',
        project: project.id,
        developer: firstDeveloper.user.id,
        tester: firstTester.user.id,
      })
    const taskId = createResponse.body.task.id

    const listResponse = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${firstTester.token}`)

    expect(listResponse.status).toBe(200)
    expect(listResponse.body.tasks).toHaveLength(1)

    const detailsResponse = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${firstDeveloper.token}`)

    expect(detailsResponse.status).toBe(200)
    expect(detailsResponse.body.task.id).toBe(taskId)

    const badIdResponse = await request(app)
      .get('/api/tasks/not-an-id')
      .set('Authorization', `Bearer ${firstDeveloper.token}`)
    expect(badIdResponse.status).toBe(400)
  })

  test('manager can reassign valid roles and rejects wrong roles or non-managers', async () => {
    const {
      manager,
      firstDeveloper,
      secondDeveloper,
      firstTester,
      secondTester,
      project,
    } = await seedTeamAndProject()

    const createResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Reassignable task',
        project: project.id,
        developer: firstDeveloper.user.id,
        tester: firstTester.user.id,
      })
    const taskId = createResponse.body.task.id

    const devCreateResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${firstDeveloper.token}`)
      .send({
        title: 'Blocked',
        project: project.id,
        developer: firstDeveloper.user.id,
        tester: firstTester.user.id,
      })
    expect(devCreateResponse.status).toBe(403)

    const devReassignResponse = await request(app)
      .patch(`/api/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${firstDeveloper.token}`)
      .send({ developer: secondDeveloper.user.id })
    expect(devReassignResponse.status).toBe(403)

    const wrongRoleReassignResponse = await request(app)
      .patch(`/api/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ developer: secondTester.user.id })
    expect(wrongRoleReassignResponse.status).toBe(400)

    const reassignResponse = await request(app)
      .patch(`/api/tasks/${taskId}/assign`)
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        developer: secondDeveloper.user.id,
        tester: secondTester.user.id,
      })

    expect(reassignResponse.status).toBe(200)
    expect(reassignResponse.body.task.developer.id).toBe(secondDeveloper.user.id)
    expect(reassignResponse.body.task.tester.id).toBe(secondTester.user.id)
    expect(reassignResponse.body.task.history).toHaveLength(2)
    expect(reassignResponse.body.task.history[1].action).toBe('reassigned')
  })

  test('users list filters by role and never returns passwordHash', async () => {
    const { manager } = await seedTeamAndProject()

    const devsResponse = await request(app)
      .get('/api/users?role=developer')
      .set('Authorization', `Bearer ${manager.token}`)

    expect(devsResponse.status).toBe(200)
    expect(devsResponse.body.users).toHaveLength(2)
    expect(devsResponse.body.users.every((user) => user.role === ROLES.DEVELOPER)).toBe(true)
    expect(devsResponse.body.users[0].passwordHash).toBeUndefined()

    const invalidRoleResponse = await request(app)
      .get('/api/users?role=admin')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(invalidRoleResponse.status).toBe(400)
  })
})
