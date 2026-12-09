const { sendError } = require('../utils/apiResponse');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formatted = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message
      }));
      return sendError(res, 'Validation failed', 400, formatted);
    }
    req[source] = result.data;
    next();
  };
}

module.exports = validate;
