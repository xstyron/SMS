const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Society } = require('../models');
const { success, error } = require('../utils/response');
const { log } = require('../utils/audit');

const login = async (req, res) => {
  try {
    const { mobile, password } = req.body;

    const user = await User.findOne({
      where: { mobile, is_active: true },
      include: [{ model: Society, as: 'society', required: false }],
    });

    if (!user) return error(res, 'Invalid credentials', 401);

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) return error(res, 'Invalid credentials', 401);

    // Check society is active for non-super-admins
    if (user.role !== 'super_admin' && user.society && user.society.status !== 'active') {
      return error(res, 'Your society account has been suspended. Contact support.', 403);
    }

    const tokenPayload = {
      id: user.id,
      role: user.role,
      society_id: user.society_id,
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

    // Update last login
    await user.update({ last_login_at: new Date() });

    await log({ userId: user.id, societyId: user.society_id, action: 'USER_LOGIN', req });

    return success(res, {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        society_id: user.society_id,
        is_first_login: user.is_first_login,
        society: user.society,
      },
    }, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    return error(res, 'Login failed', 500);
  }
};

const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    const userId = req.user.id;

    const user = await User.findByPk(userId);
    if (!user) return error(res, 'User not found', 404);

    const passwordMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!passwordMatch) return error(res, 'Current password is incorrect', 400);

    const hashedPassword = await bcrypt.hash(new_password, 12);
    await user.update({ password_hash: hashedPassword, is_first_login: false });

    await log({ userId: user.id, societyId: user.society_id, action: 'PASSWORD_CHANGED', req });

    return success(res, {}, 'Password changed successfully');
  } catch (err) {
    return error(res, 'Password change failed', 500);
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Society, as: 'society', required: false }],
    });
    return success(res, user);
  } catch (err) {
    return error(res, 'Failed to fetch profile', 500);
  }
};

const resetMemberPassword = async (req, res) => {
  try {
    const { userId } = req.params;
    const { new_password } = req.body;
    const requesterRole = req.user.role;

    const userToReset = await User.findByPk(userId);
    if (!userToReset) return error(res, 'User not found', 404);

    // Society admin can only reset members in their society
    if (requesterRole === 'society_admin') {
      if (userToReset.society_id !== req.user.society_id) {
        return error(res, 'Access denied', 403);
      }
    }

    const hashedPassword = await bcrypt.hash(new_password, 12);
    await userToReset.update({ password_hash: hashedPassword, is_first_login: true });

    await log({ userId: req.user.id, societyId: req.user.society_id, action: 'PASSWORD_RESET', entityType: 'user', entityId: userId, req });

    return success(res, {}, 'Password reset successfully');
  } catch (err) {
    return error(res, 'Password reset failed', 500);
  }
};

module.exports = { login, changePassword, getMe, resetMemberPassword };
