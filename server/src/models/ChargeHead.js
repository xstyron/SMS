const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ChargeHead = sequelize.define('ChargeHead', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT },
  charge_type: {
    type: DataTypes.ENUM('fixed', 'area_based', 'quantity_based', 'one_time', 'recurring'),
    allowNull: false,
    defaultValue: 'fixed',
  },
  amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0, comment: 'Base amount or rate per sqft or per unit' },
  is_taxable: { type: DataTypes.BOOLEAN, defaultValue: false },
  tax_percentage: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
  is_mandatory: { type: DataTypes.BOOLEAN, defaultValue: true },
  display_order: { type: DataTypes.INTEGER, defaultValue: 0 },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'charge_heads',
});

module.exports = ChargeHead;
