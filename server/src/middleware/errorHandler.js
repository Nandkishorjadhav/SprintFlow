function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  const statusCode = err.statusCode || 500
  const message = statusCode >= 500 ? 'Internal server error' : err.message

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    process.stderr.write(`${err.stack || err.message}\n`)
  }

  return res.status(statusCode).json({ message })
}

module.exports = { notFoundHandler, errorHandler }
