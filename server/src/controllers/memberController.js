const bcrypt = require('bcryptjs');
const { Member, User, Flat, Wing } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { Op } = require('sequelize');

const getMembers = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 20, search = '', flat_id, wing_id } = req.query;
    const offset = (page - 1) * limit;

    const where = { society_id: societyId };
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { mobile: { [Op.like]: `%${search}%` } },
      ];
    }
    if (flat_id) where.flat_id = flat_id;

    const flatWhere = {};
    if (wing_id) flatWhere.wing_id = wing_id;

    const { count, rows } = await Member.findAndCountAll({
      where,
      include: [
        {
          model: Flat, as: 'flat', attributes: ['id', 'flat_number', 'flat_type', 'area_sqft'],
          where: Object.keys(flatWhere).length ? flatWhere : undefined,
          required: Object.keys(flatWhere).length > 0,
          include: [{ model: Wing, as: 'wing', attributes: ['id', 'name'] }],
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']],
    });

    return paginated(res, rows, count, page, limit);
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to fetch members', 500);
  }
};

const getMember = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    let whereClause = { id: req.params.id, society_id: societyId };

    // Member can only view their own profile
    if (req.user.role === 'member') {
      whereClause = { user_id: req.user.id, society_id: societyId };
    }

    const member = await Member.findOne({
      where: whereClause,
      include: [{ model: Flat, as: 'flat', include: [{ model: Wing, as: 'wing' }] }],
    });
    if (!member) return error(res, 'Member not found', 404);
    return success(res, member);
  } catch (err) {
    return error(res, 'Failed to fetch member', 500);
  }
};

const createMember = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { flat_id, name, mobile, alternate_mobile, email, relation, is_primary,
      id_proof_type, id_proof_number, move_in_date, create_login, login_password } = req.body;

    // Verify flat belongs to society
    const flat = await Flat.findOne({ where: { id: flat_id, society_id: societyId } });
    if (!flat) return error(res, 'Flat not found in this society', 404);

    let userId = null;
    if (create_login && mobile && login_password) {
      const existingUser = await User.findOne({ where: { mobile } });
      if (existingUser) return error(res, 'Mobile already registered as user', 409);

      const hashedPassword = await bcrypt.hash(login_password, 12);
      const userAccount = await User.create({
        society_id: societyId,
        name,
        email,
        mobile,
        password_hash: hashedPassword,
        role: 'member',
        is_first_login: true,
        created_by: req.user.id,
      });
      userId = userAccount.id;
    }

    const member = await Member.create({
      society_id: societyId, flat_id, name, mobile, alternate_mobile, email,
      relation, is_primary, id_proof_type, id_proof_number, move_in_date,
      user_id: userId,
      created_by: req.user.id,
    });

    return success(res, member, 'Member created successfully', 201);
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to create member', 500);
  }
};

const updateMember = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const member = await Member.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!member) return error(res, 'Member not found', 404);
    await member.update({ ...req.body, updated_by: req.user.id });
    return success(res, member, 'Member updated successfully');
  } catch (err) {
    return error(res, 'Failed to update member', 500);
  }
};

const deleteMember = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const member = await Member.findOne({ where: { id: req.params.id, society_id: societyId } });
    if (!member) return error(res, 'Member not found', 404);
    await member.destroy();
    return success(res, {}, 'Member deleted successfully');
  } catch (err) {
    return error(res, 'Failed to delete member', 500);
  }
};

const assignLogin = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { id } = req.params;
    const { mobile, password } = req.body;

    const member = await Member.findOne({ where: { id, society_id: societyId } });
    if (!member) return error(res, 'Member not found', 404);

    const existingUser = await User.findOne({ where: { mobile } });
    if (existingUser && existingUser.id !== member.user_id) return error(res, 'Mobile already registered', 409);

    const hashedPassword = await bcrypt.hash(password, 12);

    if (member.user_id) {
      await User.update({
        mobile, password_hash: hashedPassword, is_first_login: true, updated_by: req.user.id,
      }, { where: { id: member.user_id } });
    } else {
      const userAccount = await User.create({
        society_id: societyId, name: member.name, email: member.email, mobile,
        password_hash: hashedPassword, role: 'member', is_first_login: true,
        created_by: req.user.id,
      });
      await member.update({ user_id: userAccount.id });
    }

    return success(res, {}, 'Login credentials assigned successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to assign login', 500);
  }
};

module.exports = { getMembers, getMember, createMember, updateMember, deleteMember, assignLogin };
