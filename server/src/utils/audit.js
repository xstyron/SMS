const { AuditLog } = require('../models');

const log = async ({ societyId, userId, action, entityType, entityId, oldValues, newValues, req }) => {
  try {
    await AuditLog.create({
      society_id: societyId || null,
      user_id: userId || null,
      action,
      entity_type: entityType || null,
      entity_id: entityId || null,
      old_values: oldValues || null,
      new_values: newValues || null,
      ip_address: req ? (req.ip || req.connection?.remoteAddress) : null,
      user_agent: req ? req.get('User-Agent') : null,
    });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { log };
