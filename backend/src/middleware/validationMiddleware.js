// src/middleware/validationMiddleware.js
const logger = require('../utils/logger');

/**
 * Validate request data against Joi schema
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const dataToValidate = req[source];

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Validation error:', details);
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          requestId: req.id,
          details
        }
      });
    }

    req[source] = value;
    next();
  };
};

module.exports = {
  validate
};
