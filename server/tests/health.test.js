const request = require('supertest')
const { MongoMemoryServer } = require('mongodb-memory-server')
const { createApp } = require('../src/app')
const { connectDatabase, disconnectDatabase } = require('../src/config/db')
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'

let mongoServer
let app

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
  app = createApp()
})

afterAll(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('GET /api/health', () => {
  test('returns ok and CORS header when database is connected', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', clientUrl)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      status: 'ok',
      database: 'connected',
    })
    expect(response.headers['access-control-allow-origin']).toBe(clientUrl)
  })

  test('returns 404 JSON for an unknown route', async () => {
    const response = await request(app).get('/api/does-not-exist')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      message: 'Route not found: GET /api/does-not-exist',
    })
  })

  test('returns 503 when database is disconnected', async () => {
    await disconnectDatabase()

    try {
      const response = await request(app).get('/api/health')

      expect(response.status).toBe(503)
      expect(response.body).toEqual({
        status: 'degraded',
        database: 'disconnected',
      })
    } finally {
      await connectDatabase(mongoServer.getUri())
    }
  })
})
