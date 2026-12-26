const errorHandler = (err, req, res, _next) => {
  // A malformed id in the address is a page that doesn't exist, and bad form data is the sender's mistake: neither is a server fault
  const badId = err.name === 'CastError' && err.kind === 'ObjectId'
  const fallback = badId ? 404 : err.name === 'ValidationError' ? 400 : 500
  const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : fallback
  res.status(status).json({
    message: badId ? 'Not found' : err.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}

module.exports = { errorHandler }
