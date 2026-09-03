const crypto = require('crypto');

/**
 * Request Correlation ID Middleware
 * Assigns or propagates X-Request-Id header on all incoming and outgoing requests.
 */
function requestIdMiddleware(req, res, next) {
  const incomingId = req.header('x-request-id') || req.header('X-Request-Id');
  const requestId = incomingId || `req_${crypto.randomBytes(12).toString('hex')}`;

  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  next();
}

module.exports = requestIdMiddleware;
