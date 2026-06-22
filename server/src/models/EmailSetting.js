const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EmailSetting = sequelize.define('EmailSetting', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  sender_name: { type: DataTypes.STRING(100) },
  bill_subject: { type: DataTypes.STRING(200), defaultValue: 'Maintenance Bill - {{BillingMonth}} {{BillingYear}}' },
  bill_body: { type: DataTypes.TEXT, defaultValue: 'Dear {{MemberName}},\n\nYour maintenance bill for the month of {{BillingMonth}} {{BillingYear}} has been generated.\n\nInvoice No: {{BillNumber}}\nTotal Payable: {{TotalAmount}}\nOutstanding Balance: {{OutstandingAmount}}\nDue Date: {{DueDate}}\n\nView Bill & Pay Online: {{PaymentUrl}}\n\nRegards,\n{{SocietyName}}' },
  footer: { type: DataTypes.TEXT },
}, {
  tableName: 'email_settings',
  timestamps: true,
});

module.exports = EmailSetting;
