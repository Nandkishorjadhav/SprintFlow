const bcrypt = require('bcrypt')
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

async function seedData() {
  const manager = await createAndLoginUser({
    name: 'Manager',
    email: 'manager@example.com',
    password: 'password123',
    role: ROLES.MANAGER,
  })
  const rahul = await createAndLoginUser({
    name: 'Rahul',
    email: 'rahul@example.com',
    password: 'password123',
    role: ROLES.DEVELOPER,
  })
  const otherDev = await createAndLoginUser({
    name: 'Other Dev',
    email: 'otherdev@example.com',
    password: 'password123',
    role: ROLES.DEVELOPER,
  })
  const priya = await createAndLoginUser({
    name: 'Priya',
    email: 'priya@example.com',
    password: 'password123',
    role: ROLES.TESTER,
  })
  const otherTester = await createAndLoginUser({
    name: 'Other Tester',
    email: 'othertester@example.com',
    password: 'password123',
    role: ROLES.TESTER,
  })

  const projectAlpha = (
    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'Alpha' })
  ).body.project
  const projectBeta = (
    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ name: 'Beta' })
  ).body.project

  return {
    manager,
    rahul,
    otherDev,
    priya,
    otherTester,
    projectAlpha,
    projectBeta,
  }
}

function createTask(managerToken, payload) {
  return request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${managerToken}`)
    .send(payload)
}

function moveTask(taskId, token, body) {
  return request(app)
    .patch(`/api/tasks/${taskId}/status`)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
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

describe('Task history, filters, and pagination', () => {
  test('each valid status change adds exactly one structured history entry and failed moves add none', async () => {
    const { rahul, otherDev, priya, manager, projectAlpha } = await seedData()
    const createdTask = (
      await createTask(manager.token, {
        title: 'Build timeline',
        project: projectAlpha.id,
        developer: rahul.user.id,
        tester: priya.user.id,
      })
    ).body.task

    expect(createdTask.history).toHaveLength(1)

    const failedWrongUser = await moveTask(createdTask.id, otherDev.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(failedWrongUser.status).toBe(403)

    let details = await request(app)
      .get(`/api/tasks/${createdTask.id}`)
      .set('Authorization', `Bearer ${rahul.token}`)
    expect(details.body.task.history).toHaveLength(1)

    const step1 = await moveTask(createdTask.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(step1.body.task.history).toHaveLength(2)
    expect(step1.body.task.history[1]).toMatchObject({
      action: 'status_changed',
      fromStatus: TASK_STATUSES.TODO,
      toStatus: TASK_STATUSES.IN_PROGRESS,
      reason: '',
      changedBy: { id: rahul.user.id, name: 'Rahul' },
    })

    const step2 = await moveTask(createdTask.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.IN_PROGRESS,
    })
    expect(step2.body.task.history).toHaveLength(3)

    const failedNoReason = await moveTask(createdTask.id, priya.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TESTING,
      reason: '   ',
    })
    expect(failedNoReason.status).toBe(400)

    details = await request(app)
      .get(`/api/tasks/${createdTask.id}`)
      .set('Authorization', `Bearer ${priya.token}`)
    expect(details.body.task.history).toHaveLength(3)

    const step3 = await moveTask(createdTask.id, priya.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TESTING,
      reason: 'Crash on empty input',
    })
    expect(step3.body.task.history).toHaveLength(4)
    expect(step3.body.task.history[3]).toMatchObject({
      action: 'status_changed',
      fromStatus: TASK_STATUSES.TESTING,
      toStatus: TASK_STATUSES.IN_PROGRESS,
      reason: 'Crash on empty input',
      changedBy: { id: priya.user.id, name: 'Priya' },
    })
    expect(step3.body.task.history[3].changedAt).toBeTruthy()
  })

  test('filters by project, status, and My turn', async () => {
    const {
      manager,
      rahul,
      otherDev,
      priya,
      otherTester,
      projectAlpha,
      projectBeta,
    } = await seedData()

    const alphaTodo = (
      await createTask(manager.token, {
        title: 'Alpha Todo',
        project: projectAlpha.id,
        developer: rahul.user.id,
        tester: priya.user.id,
      })
    ).body.task

    const alphaTesting = (
      await createTask(manager.token, {
        title: 'Alpha Testing',
        project: projectAlpha.id,
        developer: rahul.user.id,
        tester: priya.user.id,
      })
    ).body.task
    await moveTask(alphaTesting.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    await moveTask(alphaTesting.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.IN_PROGRESS,
    })

    await createTask(manager.token, {
      title: 'Beta Other Dev',
      project: projectBeta.id,
      developer: otherDev.user.id,
      tester: otherTester.user.id,
    })

    const byProject = await request(app)
      .get(`/api/tasks?project=${projectAlpha.id}`)
      .set('Authorization', `Bearer ${manager.token}`)
    expect(byProject.status).toBe(200)
    expect(byProject.body.tasks).toHaveLength(2)

    const byStatus = await request(app)
      .get(`/api/tasks?status=${encodeURIComponent(TASK_STATUSES.TESTING)}`)
      .set('Authorization', `Bearer ${manager.token}`)
    expect(byStatus.status).toBe(200)
    expect(byStatus.body.tasks).toHaveLength(1)
    expect(byStatus.body.tasks[0].id).toBe(alphaTesting.id)

    const rahulTurn = await request(app)
      .get('/api/tasks?myTurn=true')
      .set('Authorization', `Bearer ${rahul.token}`)
    expect(rahulTurn.status).toBe(200)
    expect(rahulTurn.body.tasks).toHaveLength(1)
    expect(rahulTurn.body.tasks[0].id).toBe(alphaTodo.id)

    const priyaTurn = await request(app)
      .get('/api/tasks?myTurn=true')
      .set('Authorization', `Bearer ${priya.token}`)
    expect(priyaTurn.status).toBe(200)
    expect(priyaTurn.body.tasks).toHaveLength(1)
    expect(priyaTurn.body.tasks[0].id).toBe(alphaTesting.id)

    const managerTurn = await request(app)
      .get('/api/tasks?myTurn=true')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(managerTurn.status).toBe(200)
    expect(managerTurn.body.tasks).toHaveLength(0)
  })

  test('paginates tasks and rejects invalid query params', async () => {
    const { manager, rahul, priya, projectAlpha } = await seedData()

    for (let index = 1; index <= 6; index += 1) {
      await createTask(manager.token, {
        title: `Task ${index}`,
        project: projectAlpha.id,
        developer: rahul.user.id,
        tester: priya.user.id,
      })
    }

    const pageOne = await request(app)
      .get('/api/tasks?page=1&limit=4')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(pageOne.status).toBe(200)
    expect(pageOne.body.tasks).toHaveLength(4)
    expect(pageOne.body.pagination).toEqual({
      page: 1,
      limit: 4,
      totalTasks: 6,
      totalPages: 2,
    })

    const pageTwo = await request(app)
      .get('/api/tasks?page=2&limit=4')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(pageTwo.status).toBe(200)
    expect(pageTwo.body.tasks).toHaveLength(2)

    const badStatus = await request(app)
      .get('/api/tasks?status=Unknown')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(badStatus.status).toBe(400)

    const badPage = await request(app)
      .get('/api/tasks?page=0')
      .set('Authorization', `Bearer ${manager.token}`)
    expect(badPage.status).toBe(400)
  })
})
