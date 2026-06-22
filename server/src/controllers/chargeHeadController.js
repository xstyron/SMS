const { ChargeHead } = require('../models');
const { success, error } = require('../utils/response');

const getChargeHeads = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const charges = await ChargeHead.findAll({
      where: { society_id: societyId },
      order: [['display_order', 'ASC'], ['name', 'ASC']],
    });
    return success(res, charges);
  } catch (err) {
    return error(res, 'Failed to fetch charge heads', 500);
  }
};

const createChargeHead = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const charge = await ChargeHead.create({ ...req.body, society_id: societyId, created_by: req.user.id });
    return success(res, charge, 'Charge head created', 201);
  } catch (err) {
    return error(res, 'Failed to create charge head', 500);
  }
};

const updateChargeHead = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const charge = await ChargeHead.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!charge) return error(res, 'Charge head not found', 404);
    await charge.update({ ...req.body, updated_by: req.user.id });
    return success(res, charge, 'Charge head updated');
  } catch (err) {
    return error(res, 'Failed to update charge head', 500);
  }
};

const deleteChargeHead = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const charge = await ChargeHead.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!charge) return error(res, 'Charge head not found', 404);
    await charge.destroy();
    return success(res, {}, 'Charge head deleted');
  } catch (err) {
    return error(res, 'Failed to delete charge head', 500);
  }
};

module.exports = { getChargeHeads, createChargeHead, updateChargeHead, deleteChargeHead };
