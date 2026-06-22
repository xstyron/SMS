const bcrypt = require('bcryptjs');
const { Society, User, Flat, Member, Bill, Payment } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { log } = require('../utils/audit');
const { Op } = require('sequelize');

const createSociety = async (req, res) => {
  try {
    const {
      name, registration_number, address, city, state, pincode,
      contact_mobile, contact_email, gst_number, pan_number,
      billing_cycle_day, due_days, late_fee_enabled, late_fee_type, late_fee_amount,
      admin_name, admin_mobile, admin_email, admin_password,
    } = req.body;

    // Check duplicate mobile for admin
    const existingUser = await User.findOne({ where: { mobile: admin_mobile } });
    if (existingUser) return error(res, 'Mobile number already registered', 409);

    const society = await Society.create({
      name, registration_number, address, city, state, pincode,
      contact_mobile, contact_email, gst_number, pan_number,
      billing_cycle_day: billing_cycle_day || 1,
      due_days: due_days || 15,
      late_fee_enabled: late_fee_enabled || false,
      late_fee_type: late_fee_type || 'fixed',
      late_fee_amount: late_fee_amount || 0,
      status: 'active',
      created_by: req.user.id,
    });

    // Create society admin user
    const hashedPassword = await bcrypt.hash(admin_password, 12);
    const adminUser = await User.create({
      society_id: society.id,
      name: admin_name,
      email: admin_email,
      mobile: admin_mobile,
      password_hash: hashedPassword,
      role: 'society_admin',
      is_first_login: true,
      created_by: req.user.id,
    });

    await log({ userId: req.user.id, action: 'SOCIETY_CREATED', entityType: 'society', entityId: society.id, newValues: { name }, req });

    return success(res, { society, adminUser: { id: adminUser.id, name: adminUser.name, mobile: adminUser.mobile } }, 'Society created successfully', 201);
  } catch (err) {
    console.error('Create society error:', err);
    return error(res, 'Failed to create society', 500);
  }
};

const getAllSocieties = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (search) where.name = { [Op.like]: `%${search}%` };
    if (status) where.status = status;

    const { count, rows } = await Society.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      paranoid: true,
    });

    // Attach counts
    const societiesWithStats = await Promise.all(rows.map(async (s) => {
      const flatCount = await Flat.count({ where: { society_id: s.id } });
      const memberCount = await Member.count({ where: { society_id: s.id } });
      return { ...s.toJSON(), flat_count: flatCount, member_count: memberCount };
    }));

    return paginated(res, societiesWithStats, count, page, limit);
  } catch (err) {
    return error(res, 'Failed to fetch societies', 500);
  }
};

const getSociety = async (req, res) => {
  try {
    const { id } = req.params;
    const society = await Society.findByPk(id);
    if (!society) return error(res, 'Society not found', 404);

    const flatCount = await Flat.count({ where: { society_id: id } });
    const memberCount = await Member.count({ where: { society_id: id } });
    const adminUsers = await User.findAll({ where: { society_id: id, role: 'society_admin' }, attributes: { exclude: ['password_hash'] } });

    return success(res, { ...society.toJSON(), flat_count: flatCount, member_count: memberCount, admins: adminUsers });
  } catch (err) {
    return error(res, 'Failed to fetch society', 500);
  }
};

const updateSociety = async (req, res) => {
  try {
    const { id } = req.params;
    const society = await Society.findByPk(id);
    if (!society) return error(res, 'Society not found', 404);

    const oldValues = society.toJSON();
    await society.update({ ...req.body, updated_by: req.user.id });

    await log({ userId: req.user.id, action: 'SOCIETY_UPDATED', entityType: 'society', entityId: id, oldValues, newValues: req.body, req });

    return success(res, society, 'Society updated successfully');
  } catch (err) {
    return error(res, 'Failed to update society', 500);
  }
};

const toggleSocietyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const society = await Society.findByPk(id);
    if (!society) return error(res, 'Society not found', 404);

    const newStatus = society.status === 'active' ? 'inactive' : 'active';
    await society.update({ status: newStatus, updated_by: req.user.id });

    await log({ userId: req.user.id, action: `SOCIETY_${newStatus.toUpperCase()}`, entityType: 'society', entityId: id, req });

    return success(res, { status: newStatus }, `Society ${newStatus} successfully`);
  } catch (err) {
    return error(res, 'Failed to toggle society status', 500);
  }
};

const getSuperAdminDashboard = async (req, res) => {
  try {
    const totalSocieties = await Society.count();
    const activeSocieties = await Society.count({ where: { status: 'active' } });
    const totalFlats = await Flat.count();
    const totalMembers = await Member.count({ where: { is_active: true } });

    const recentSocieties = await Society.findAll({
      order: [['created_at', 'DESC']],
      limit: 5,
    });

    return success(res, { totalSocieties, activeSocieties, totalFlats, totalMembers, recentSocieties });
  } catch (err) {
    return error(res, 'Dashboard fetch failed', 500);
  }
};

const getSocietyProfile = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const society = await Society.findByPk(societyId);
    if (!society) return error(res, 'Society not found', 404);

    return success(res, society);
  } catch (err) {
    return error(res, 'Failed to fetch society profile', 500);
  }
};

const updateSocietyProfile = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const society = await Society.findByPk(societyId);
    if (!society) return error(res, 'Society not found', 404);

    const { 
      name, registration_number, address, city, state, pincode, 
      contact_mobile, contact_email, gst_number, pan_number, logo_url, 
      billing_cycle_day, due_days, late_fee_enabled, late_fee_type, late_fee_amount 
    } = req.body;

    const oldValues = society.toJSON();
    await society.update({ 
      name, registration_number, address, city, state, pincode, 
      contact_mobile, contact_email, gst_number, pan_number, logo_url, 
      billing_cycle_day, due_days, late_fee_enabled, late_fee_type, late_fee_amount,
      updated_by: req.user.id 
    });

    await log({ userId: req.user.id, action: 'SOCIETY_PROFILE_UPDATED', entityType: 'society', entityId: societyId, oldValues, newValues: req.body, req });

    return success(res, society, 'Society profile updated successfully');
  } catch (err) {
    console.error('Update society profile error:', err);
    return error(res, 'Failed to update society profile', 500);
  }
};

module.exports = { 
  createSociety, getAllSocieties, getSociety, updateSociety, toggleSocietyStatus, getSuperAdminDashboard,
  getSocietyProfile, updateSocietyProfile
};
