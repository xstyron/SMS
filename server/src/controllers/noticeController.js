const { Notice } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { Op } = require('sequelize');

const getNotices = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const where = { society_id: societyId, is_published: true };
    // Non-admins cannot see unpublished notices
    if (req.user.role === 'society_admin') delete where.is_published;

    const { count, rows } = await Notice.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
    });
    return paginated(res, rows, count, page, limit);
  } catch (err) {
    return error(res, 'Failed to fetch notices', 500);
  }
};

const createNotice = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const notice = await Notice.create({ ...req.body, society_id: societyId, created_by: req.user.id });
    return success(res, notice, 'Notice created', 201);
  } catch (err) {
    return error(res, 'Failed to create notice', 500);
  }
};

const updateNotice = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const notice = await Notice.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!notice) return error(res, 'Notice not found', 404);
    await notice.update({ ...req.body, updated_by: req.user.id });
    return success(res, notice, 'Notice updated');
  } catch (err) {
    return error(res, 'Failed to update notice', 500);
  }
};

const deleteNotice = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const notice = await Notice.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!notice) return error(res, 'Notice not found', 404);
    await notice.destroy();
    return success(res, {}, 'Notice deleted');
  } catch (err) {
    return error(res, 'Failed to delete notice', 500);
  }
};

module.exports = { getNotices, createNotice, updateNotice, deleteNotice };
