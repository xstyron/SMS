const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BillItem = sequelize.define('BillItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bill_id: { type: DataTypes.INTEGER, allowNull: false },
  charge_head_id: { type: DataTypes.INTEGER, allowNull: false },
  charge_head_name: { type: DataTypes.STRING(150), allowNull: false },
  charge_type: { type: DataTypes.STRING(50) },
  quantity: { type: DataTypes.DECIMAL(10, 2), defaultValue: 1 },
  rate: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  tax_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  display_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'bill_items',
});

module.exports = BillItem;
