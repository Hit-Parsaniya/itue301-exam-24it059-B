function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const requestedStatus = Number(error.status || error.statusCode);
  let status =
    Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus <= 599
      ? requestedStatus
      : 500;
  let message = status >= 500 ? 'Internal server error' : error.message;
  let details;

  if (error.code === 11000) {
    status = 409;
    message = 'A record with that value already exists';
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = 'Request validation failed';
    details = Object.fromEntries(
      Object.entries(error.errors).map(([field, issue]) => [
        field,
        issue.message,
      ]),
    );
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Request contains an invalid value';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON';
  } else if (status >= 500) {
    console.error('Unhandled request error:', error);
  }

  const response = {
    success: false,
    error: { message: message || 'Request failed' },
  };

  if (details) {
    response.error.details = details;
  }

  return res.status(status).json(response);
}

module.exports = errorHandler;
