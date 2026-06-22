const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EmailLog = sequelize.define('EmailLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  member_id: { type: DataTypes.INTEGER, allowNull: true },
  bill_id: { type: DataTypes.INTEGER, allowNull: true },
  type: { type: DataTypes.ENUM('bill', 'receipt', 'notice', 'other'), defaultValue: 'bill' },
  recipient_email: { type: DataTypes.STRING(150), allowNull: false },
  subject: { type: DataTypes.STRING(300) },
  status: { type: DataTypes.ENUM('pending', 'sent', 'failed'), defaultValue: 'pending' },
  error_message: { type: DataTypes.TEXT },
  sent_at: { type: DataTypes.DATE },
  created_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'email_logs',
  timestamps: true,
});

module.exports = EmailLog;
