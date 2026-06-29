const { validationResult } = require('express-validator');
const { HttpError } = require('./errorHandler');

function validate(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new HttpError(400, 'Validation failed', errors.array()));
  }
  next();
}

module.exports = { validate };
