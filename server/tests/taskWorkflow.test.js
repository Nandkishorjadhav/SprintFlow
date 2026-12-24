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

async function seedWorkflowTask() {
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

  const projectResponse = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${manager.token}`)
    .send({ name: 'SprintFlow' })

  const taskResponse = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${manager.token}`)
    .send({
      title: 'Add checkout button',
      project: projectResponse.body.project.id,
      developer: rahul.user.id,
      tester: priya.user.id,
    })

  return { manager, rahul, otherDev, priya, task: taskResponse.body.task }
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

describe('Task workflow API', () => {
  test('completes Rahul and Priya full workflow including send-back', async () => {
    const { rahul, priya, task } = await seedWorkflowTask()

    const startRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(startRes.status).toBe(200)
    expect(startRes.body.task.status).toBe(TASK_STATUSES.IN_PROGRESS)

    const testingRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.IN_PROGRESS,
    })
    expect(testingRes.status).toBe(200)
    expect(testingRes.body.task.status).toBe(TASK_STATUSES.TESTING)

    const sendBackRes = await moveTask(task.id, priya.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TESTING,
      reason: 'Fix alignment on mobile',
    })
    expect(sendBackRes.status).toBe(200)
    expect(sendBackRes.body.task.status).toBe(TASK_STATUSES.IN_PROGRESS)
    expect(sendBackRes.body.task.history.at(-1).note).toContain(
      'Fix alignment on mobile',
    )

    const retestRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.IN_PROGRESS,
    })
    expect(retestRes.status).toBe(200)

    const doneRes = await moveTask(task.id, priya.token, {
      status: TASK_STATUSES.DONE,
      expectedStatus: TASK_STATUSES.TESTING,
    })
    expect(doneRes.status).toBe(200)
    expect(doneRes.body.task.status).toBe(TASK_STATUSES.DONE)
    expect(doneRes.body.task.history).toHaveLength(6)

    const reopenRes = await moveTask(task.id, priya.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.DONE,
      reason: 'Try reopening',
    })
    expect(reopenRes.status).toBe(400)
  })

  test('rejects wrong user, skipped step, and empty send-back reason', async () => {
    const { manager, rahul, otherDev, priya, task } = await seedWorkflowTask()

    const wrongUserRes = await moveTask(task.id, otherDev.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(wrongUserRes.status).toBe(403)

    const managerMoveRes = await moveTask(task.id, manager.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(managerMoveRes.status).toBe(403)

    const skippedRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(skippedRes.status).toBe(400)

    await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.TESTING,
      expectedStatus: TASK_STATUSES.IN_PROGRESS,
    })

    const emptyReasonRes = await moveTask(task.id, priya.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TESTING,
      reason: '   ',
    })
    expect(emptyReasonRes.status).toBe(400)
  })

  test('returns 409 when expectedStatus is stale', async () => {
    const { rahul, task } = await seedWorkflowTask()

    const firstRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(firstRes.status).toBe(200)

    const staleRes = await moveTask(task.id, rahul.token, {
      status: TASK_STATUSES.IN_PROGRESS,
      expectedStatus: TASK_STATUSES.TODO,
    })
    expect(staleRes.status).toBe(409)
  })
})
