const { Wing } = require('../models');
const { success, error } = require('../utils/response');

const getWings = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const wings = await Wing.findAll({ where: { society_id: societyId, is_active: true }, order: [['name', 'ASC']] });
    return success(res, wings);
  } catch (err) {
    return error(res, 'Failed to fetch wings', 500);
  }
};

const createWing = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { name, description } = req.body;
    const wing = await Wing.create({ society_id: societyId, name, description, created_by: req.user.id });
    return success(res, wing, 'Wing created successfully', 201);
  } catch (err) {
    return error(res, 'Failed to create wing', 500);
  }
};

const updateWing = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const wing = await Wing.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!wing) return error(res, 'Wing not found', 404);
    await wing.update({ ...req.body, updated_by: req.user.id });
    return success(res, wing, 'Wing updated successfully');
  } catch (err) {
    return error(res, 'Failed to update wing', 500);
  }
};

const deleteWing = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const wing = await Wing.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!wing) return error(res, 'Wing not found', 404);
    await wing.update({ is_active: false });
    return success(res, {}, 'Wing deleted successfully');
  } catch (err) {
    return error(res, 'Failed to delete wing', 500);
  }
};

module.exports = { getWings, createWing, updateWing, deleteWing };
