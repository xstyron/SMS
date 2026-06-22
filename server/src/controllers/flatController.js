const { Flat, Wing, Member } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { Op } = require('sequelize');

const getFlats = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 20, search = '', wing_id, status } = req.query;
    const offset = (page - 1) * limit;

    const where = { society_id: societyId };
    if (search) where.flat_number = { [Op.like]: `%${search}%` };
    if (wing_id) where.wing_id = wing_id;
    if (status) where.is_active = status === 'active';

    const { count, rows } = await Flat.findAndCountAll({
      where,
      include: [
        { model: Wing, as: 'wing', attributes: ['id', 'name'] },
        { model: Member, as: 'members', where: { is_primary: true }, required: false, attributes: ['id', 'name', 'mobile'] },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['flat_number', 'ASC']],
    });

    return paginated(res, rows, count, page, limit);
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to fetch flats', 500);
  }
};

const getFlat = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const flat = await Flat.findOne({
      where: { id: req.params.id, society_id: societyId },
      include: [
        { model: Wing, as: 'wing' },
        { model: Member, as: 'members' },
      ],
    });
    if (!flat) return error(res, 'Flat not found', 404);
    return success(res, flat);
  } catch (err) {
    return error(res, 'Failed to fetch flat', 500);
  }
};

const createFlat = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const existing = await Flat.findOne({ where: { society_id: societyId, flat_number: req.body.flat_number, wing_id: req.body.wing_id || null } });
    if (existing) return error(res, 'Flat number already exists in this wing', 409);

    const flat = await Flat.create({ ...req.body, society_id: societyId, created_by: req.user.id });
    return success(res, flat, 'Flat created successfully', 201);
  } catch (err) {
    return error(res, 'Failed to create flat', 500);
  }
};

const updateFlat = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const flat = await Flat.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!flat) return error(res, 'Flat not found', 404);
    await flat.update({ ...req.body, updated_by: req.user.id });
    return success(res, flat, 'Flat updated successfully');
  } catch (err) {
    return error(res, 'Failed to update flat', 500);
  }
};

const deleteFlat = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const flat = await Flat.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!flat) return error(res, 'Flat not found', 404);
    await flat.destroy();
    return success(res, {}, 'Flat deleted successfully');
  } catch (err) {
    return error(res, 'Failed to delete flat', 500);
  }
};

module.exports = { getFlats, getFlat, createFlat, updateFlat, deleteFlat };
