const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Society = sequelize.define('Society', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(200), allowNull: false },
  registration_number: { type: DataTypes.STRING(100) },
  address: { type: DataTypes.TEXT },
  city: { type: DataTypes.STRING(100) },
  state: { type: DataTypes.STRING(100) },
  pincode: { type: DataTypes.STRING(10) },
  contact_mobile: { type: DataTypes.STRING(15) },
  contact_email: { type: DataTypes.STRING(150) },
  gst_number: { type: DataTypes.STRING(20) },
  pan_number: { type: DataTypes.STRING(20) },
  billing_cycle_day: { type: DataTypes.INTEGER, defaultValue: 1, comment: 'Day of month when billing is generated' },
  due_days: { type: DataTypes.INTEGER, defaultValue: 15, comment: 'Days after billing date for payment due' },
  late_fee_enabled: { type: DataTypes.BOOLEAN, defaultValue: false },
  late_fee_type: { type: DataTypes.ENUM('fixed', 'percentage'), defaultValue: 'fixed' },
  late_fee_amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  logo_url: { type: DataTypes.STRING(500) },
  status: { type: DataTypes.ENUM('active', 'inactive', 'suspended'), defaultValue: 'active' },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
  deleted_at: { type: DataTypes.DATE },
}, {
  tableName: 'societies',
  paranoid: true,
  deletedAt: 'deleted_at',
});

module.exports = Society;
