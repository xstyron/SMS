const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error('Global error handler:', err);

  if (err.name === 'SequelizeValidationError') {
    return error(res, 'Database validation error', 422, err.errors.map(e => ({ msg: e.message, param: e.path })));
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return error(res, 'Duplicate entry - record already exists', 409);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return error(res, 'Referenced record does not exist', 400);
  }

  return error(res, err.message || 'Internal server error', err.status || 500);
};

module.exports = { errorHandler };
