const { z } = require('zod')
const {
  ALL_TASK_PRIORITIES,
  ALL_TASK_STATUSES,
  TASK_PRIORITIES,
} = require('../utils/constants')

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format.')

const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters.')
    .max(120, 'Task title must be at most 120 characters.'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters.')
    .optional()
    .default(''),
  project: objectIdSchema,
  priority: z.enum(ALL_TASK_PRIORITIES).optional().default(TASK_PRIORITIES.MEDIUM),
  developer: objectIdSchema,
  tester: objectIdSchema,
})

const reassignTaskSchema = z
  .object({
    developer: objectIdSchema.optional(),
    tester: objectIdSchema.optional(),
  })
  .refine((fields) => Boolean(fields.developer || fields.tester), {
    message: 'Provide a developer or tester to assign.',
  })

const changeTaskStatusSchema = z.object({
  status: z.enum(ALL_TASK_STATUSES, {
    error: 'Invalid target status.',
  }),
  expectedStatus: z.enum(ALL_TASK_STATUSES).optional(),
  reason: z.string().max(500, 'Reason must be at most 500 characters.').optional(),
})

module.exports = {
  createTaskSchema,
  reassignTaskSchema,
  changeTaskStatusSchema,
}
