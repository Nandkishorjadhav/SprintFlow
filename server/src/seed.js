require('dotenv').config({ quiet: true })
const bcrypt = require('bcrypt')
const { connectDatabase, disconnectDatabase } = require('./config/db')
const { User } = require('./models/User')
const { ROLES } = require('./utils/constants')

const SALT_ROUNDS = 10

async function seedManager() {
  const name = process.env.SEED_MANAGER_NAME
  const email = process.env.SEED_MANAGER_EMAIL?.trim().toLowerCase()
  const password = process.env.SEED_MANAGER_PASSWORD

  if (!name || !email || !password) {
    throw new Error(
      'SEED_MANAGER_NAME, SEED_MANAGER_EMAIL, and SEED_MANAGER_PASSWORD are required.',
    )
  }

  await connectDatabase(process.env.MONGO_URI)

  const existingManager = await User.findOne({ email })
  if (existingManager) {
    process.stdout.write(`Manager already exists for ${email}\n`)
    return
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.MANAGER,
  })

  process.stdout.write(`Seeded manager account for ${email}\n`)
}

seedManager()
  .finally(() => disconnectDatabase())
  .catch((error) => {
    process.stderr.write(`Seed failed: ${error.message}\n`)
    process.exit(1)
  })
