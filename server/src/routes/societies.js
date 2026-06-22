const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createSociety, getAllSocieties, getSociety, updateSociety, toggleSocietyStatus, getSuperAdminDashboard
} = require('../controllers/societyController');

router.use(authenticate, authorize('super_admin'));

router.get('/dashboard', getSuperAdminDashboard);
router.get('/', getAllSocieties);
router.get('/:id', getSociety);
router.post('/', [
  body('name').notEmpty(),
  body('admin_name').notEmpty(),
  body('admin_mobile').isMobilePhone(),
  body('admin_password').isLength({ min: 6 }),
], validate, createSociety);
router.put('/:id', updateSociety);
router.patch('/:id/toggle-status', toggleSocietyStatus);

module.exports = router;
