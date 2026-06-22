const sequelize = require('../config/database');

const Society = require('./Society');
const User = require('./User');
const Wing = require('./Wing');
const Flat = require('./Flat');
const Member = require('./Member');
const ChargeHead = require('./ChargeHead');
const BillingTemplate = require('./BillingTemplate');
const BillingTemplateItem = require('./BillingTemplateItem');
const Bill = require('./Bill');
const BillItem = require('./BillItem');
const Payment = require('./Payment');
const LedgerEntry = require('./LedgerEntry');
const Notice = require('./Notice');
const AuditLog = require('./AuditLog');
const PrintSetting = require('./PrintSetting');
const EmailSetting = require('./EmailSetting');
const EmailLog = require('./EmailLog');

// Society associations
Society.hasMany(User, { foreignKey: 'society_id', as: 'users' });
Society.hasMany(Wing, { foreignKey: 'society_id', as: 'wings' });
Society.hasMany(Flat, { foreignKey: 'society_id', as: 'flats' });
Society.hasMany(Member, { foreignKey: 'society_id', as: 'members' });
Society.hasMany(ChargeHead, { foreignKey: 'society_id', as: 'chargeHeads' });
Society.hasMany(BillingTemplate, { foreignKey: 'society_id', as: 'billingTemplates' });
Society.hasMany(Bill, { foreignKey: 'society_id', as: 'bills' });
Society.hasMany(Notice, { foreignKey: 'society_id', as: 'notices' });
Society.hasOne(PrintSetting, { foreignKey: 'society_id', as: 'printSettings' });
Society.hasOne(EmailSetting, { foreignKey: 'society_id', as: 'emailSettings' });
Society.hasMany(EmailLog, { foreignKey: 'society_id', as: 'emailLogs' });

// User associations
User.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });

// Wing associations
Wing.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
Wing.hasMany(Flat, { foreignKey: 'wing_id', as: 'flats' });

// Flat associations
Flat.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
Flat.belongsTo(Wing, { foreignKey: 'wing_id', as: 'wing' });
Flat.hasMany(Member, { foreignKey: 'flat_id', as: 'members' });
Flat.hasMany(Bill, { foreignKey: 'flat_id', as: 'bills' });
Flat.hasMany(Payment, { foreignKey: 'flat_id', as: 'payments' });
Flat.hasMany(LedgerEntry, { foreignKey: 'flat_id', as: 'ledgerEntries' });

// Member associations
Member.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
Member.belongsTo(Flat, { foreignKey: 'flat_id', as: 'flat' });
Member.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Member.hasMany(Bill, { foreignKey: 'member_id', as: 'bills' });
Member.hasMany(Payment, { foreignKey: 'member_id', as: 'payments' });

// ChargeHead associations
ChargeHead.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
ChargeHead.hasMany(BillingTemplateItem, { foreignKey: 'charge_head_id', as: 'templateItems' });

// BillingTemplate associations
BillingTemplate.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
BillingTemplate.hasMany(BillingTemplateItem, { foreignKey: 'template_id', as: 'items' });
BillingTemplate.hasMany(Bill, { foreignKey: 'template_id', as: 'bills' });

// BillingTemplateItem associations
BillingTemplateItem.belongsTo(BillingTemplate, { foreignKey: 'template_id', as: 'template' });
BillingTemplateItem.belongsTo(ChargeHead, { foreignKey: 'charge_head_id', as: 'chargeHead' });

// Bill associations
Bill.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
Bill.belongsTo(Flat, { foreignKey: 'flat_id', as: 'flat' });
Bill.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
Bill.belongsTo(BillingTemplate, { foreignKey: 'template_id', as: 'template' });
Bill.hasMany(BillItem, { foreignKey: 'bill_id', as: 'items' });
Bill.hasMany(Payment, { foreignKey: 'bill_id', as: 'payments' });
Bill.hasMany(EmailLog, { foreignKey: 'bill_id', as: 'emailLogs' });

// BillItem associations
BillItem.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });
BillItem.belongsTo(ChargeHead, { foreignKey: 'charge_head_id', as: 'chargeHead' });

// Payment associations
Payment.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
Payment.belongsTo(Flat, { foreignKey: 'flat_id', as: 'flat' });
Payment.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
Payment.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });

// LedgerEntry associations
LedgerEntry.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
LedgerEntry.belongsTo(Flat, { foreignKey: 'flat_id', as: 'flat' });
LedgerEntry.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });

// Notice associations
Notice.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });

// PrintSetting associations
PrintSetting.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });

// EmailSetting associations
EmailSetting.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });

// EmailLog associations
EmailLog.belongsTo(Society, { foreignKey: 'society_id', as: 'society' });
EmailLog.belongsTo(Member, { foreignKey: 'member_id', as: 'member' });
EmailLog.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });

module.exports = {
  sequelize,
  Society,
  User,
  Wing,
  Flat,
  Member,
  ChargeHead,
  BillingTemplate,
  BillingTemplateItem,
  Bill,
  BillItem,
  Payment,
  LedgerEntry,
  Notice,
  AuditLog,
  PrintSetting,
  EmailSetting,
  EmailLog,
};
