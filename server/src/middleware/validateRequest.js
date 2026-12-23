const { AppError } = require('../utils/AppError')

function validateBody(schema) {
  return (req, res, next) => {
    const parsedResult = schema.safeParse(req.body)

    if (!parsedResult.success) {
      const firstIssueMessage =
        parsedResult.error.issues[0]?.message || 'Invalid request body.'
      return next(new AppError(firstIssueMessage, 400))
    }

    req.body = parsedResult.data
    return next()
  }
}

module.exports = { validateBody }
