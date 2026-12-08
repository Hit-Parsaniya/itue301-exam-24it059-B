const jwt = require('jsonwebtoken');

function createUnauthorizedError() {
  const error = new Error('Authentication required');
  error.status = 401;
  return error;
}

function authGuard(req, res, next) {
  const authorization = req.get('authorization');
  const match = authorization && authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(createUnauthorizedError());
  }

  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT_SECRET is not configured');
    error.status = 500;
    return next(error);
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);

    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.id !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      return next(createUnauthorizedError());
    }

    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (_error) {
    return next(createUnauthorizedError());
  }
}

module.exports = authGuard;
