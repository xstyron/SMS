const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  flat_id: { type: DataTypes.INTEGER, allowNull: false },
  member_id: { type: DataTypes.INTEGER, allowNull: true },
  bill_id: { type: DataTypes.INTEGER, allowNull: true, comment: 'null means on-account payment' },
  receipt_number: { type: DataTypes.STRING(50), unique: true },
  payment_date: { type: DataTypes.DATEONLY, allowNull: false },
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  payment_mode: { type: DataTypes.ENUM('cash', 'cheque', 'upi', 'bank_transfer', 'other'), allowNull: false },
  reference_number: { type: DataTypes.STRING(100), comment: 'Cheque no, UPI ref, NEFT ref' },
  bank_name: { type: DataTypes.STRING(100) },
  notes: { type: DataTypes.TEXT },
  status: { type: DataTypes.ENUM('active', 'cancelled'), defaultValue: 'active' },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'payments',
});

module.exports = Payment;
