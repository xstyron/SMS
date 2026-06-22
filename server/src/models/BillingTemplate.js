const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BillingTemplate = sequelize.define('BillingTemplate', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(200), allowNull: false },
  billing_month: { type: DataTypes.INTEGER, allowNull: false, comment: '1-12' },
  billing_year: { type: DataTypes.INTEGER, allowNull: false },
  due_date: { type: DataTypes.DATEONLY },
  notes: { type: DataTypes.TEXT },
  status: { type: DataTypes.ENUM('draft', 'published'), defaultValue: 'draft' },
  published_at: { type: DataTypes.DATE },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'billing_templates',
});

module.exports = BillingTemplate;
