const { error } = require('../utils/response');

/**
 * Tenant isolation middleware.
 * Ensures society_admin and member can only access their own society's data.
 * Attaches society_id to req for downstream use.
 */
const tenantMiddleware = (req, res, next) => {
  const { role, society_id } = req.user;

  if (role === 'super_admin') {
    // Super admin can optionally specify a society via query or param
    req.tenantId = null;
    return next();
  }

  if (!society_id) {
    return error(res, 'Tenant context not found', 403);
  }

  req.tenantId = society_id;
  next();
};

/**
 * Validates that a requested society_id matches the user's society_id (for non-super-admins).
 */
const enforceTenant = (paramName = 'societyId') => {
  return (req, res, next) => {
    const { role, society_id } = req.user;

    if (role === 'super_admin') return next();

    const requestedId = parseInt(req.params[paramName] || req.body[paramName] || req.query[paramName]);

    if (requestedId && requestedId !== society_id) {
      return error(res, 'Access to this resource is not allowed', 403);
    }

    next();
  };
};

module.exports = { tenantMiddleware, enforceTenant };
