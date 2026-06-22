const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BillingTemplateItem = sequelize.define('BillingTemplateItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  template_id: { type: DataTypes.INTEGER, allowNull: false },
  charge_head_id: { type: DataTypes.INTEGER, allowNull: false },
  charge_type: { type: DataTypes.ENUM('fixed', 'area_based', 'quantity_based', 'one_time', 'recurring'), allowNull: false },
  amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  display_order: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'billing_template_items',
});

module.exports = BillingTemplateItem;
