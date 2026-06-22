const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { login, changePassword, getMe, resetMemberPassword } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.post('/login', [
  body('mobile').notEmpty().withMessage('Mobile is required'),
  body('password').notEmpty().withMessage('Password is required'),
], validate, login);

router.get('/me', authenticate, getMe);

router.put('/change-password', authenticate, [
  body('current_password').notEmpty(),
  body('new_password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], validate, changePassword);

router.put('/reset-password/:userId', authenticate, [
  body('new_password').isLength({ min: 6 }),
], validate, resetMemberPassword);

module.exports = router;
