const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Bill = sequelize.define('Bill', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  flat_id: { type: DataTypes.INTEGER, allowNull: false },
  member_id: { type: DataTypes.INTEGER, allowNull: true },
  template_id: { type: DataTypes.INTEGER, allowNull: true },
  bill_number: { type: DataTypes.STRING(50), unique: true },
  billing_month: { type: DataTypes.INTEGER, allowNull: false },
  billing_year: { type: DataTypes.INTEGER, allowNull: false },
  bill_date: { type: DataTypes.DATEONLY },
  due_date: { type: DataTypes.DATEONLY },
  previous_balance: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  current_charges: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  late_fee: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  total_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  amount_paid: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  outstanding_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  status: { type: DataTypes.ENUM('draft', 'published', 'paid', 'partially_paid', 'overdue'), defaultValue: 'draft' },
  notes: { type: DataTypes.TEXT },
  published_at: { type: DataTypes.DATE },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'bills',
});

module.exports = Bill;
