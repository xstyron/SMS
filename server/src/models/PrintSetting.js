const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PrintSetting = sequelize.define('PrintSetting', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  invoice_title: { type: DataTypes.STRING(150), defaultValue: 'MAINTENANCE INVOICE' },
  receipt_title: { type: DataTypes.STRING(150), defaultValue: 'PAYMENT RECEIPT' },
  header_note: { type: DataTypes.TEXT },
  footer_note: { type: DataTypes.TEXT },
  terms_conditions: { type: DataTypes.TEXT },
  authorized_signatory_text: { type: DataTypes.STRING(150), defaultValue: 'Authorized Signatory' },
  show_registration_number: { type: DataTypes.BOOLEAN, defaultValue: true },
  logo_url: { type: DataTypes.STRING(500) },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'print_settings',
  timestamps: true,
});

module.exports = PrintSetting;
