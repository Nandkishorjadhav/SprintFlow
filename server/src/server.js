require('dotenv').config({ quiet: true })
const { connectDatabase } = require('./config/db')
const { createApp } = require('./app')

const port = Number(process.env.PORT) || 5000

async function startServer() {
  await connectDatabase(process.env.MONGO_URI)

  const app = createApp()
  app.listen(port, () => {
    console.log(`Server is listening on port ${port}`)
  })
}

startServer().catch((err) => {
  console.log(`Failed to start server: ${err.message}\n`)
  process.exit(1)
})
