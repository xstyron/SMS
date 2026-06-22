const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LedgerEntry = sequelize.define('LedgerEntry', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  flat_id: { type: DataTypes.INTEGER, allowNull: false },
  member_id: { type: DataTypes.INTEGER, allowNull: true },
  entry_date: { type: DataTypes.DATEONLY, allowNull: false },
  entry_type: {
    type: DataTypes.ENUM('opening_balance', 'bill', 'payment', 'late_fee', 'adjustment', 'credit_note'),
    allowNull: false,
  },
  description: { type: DataTypes.STRING(300) },
  debit_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0, comment: 'Amount owed by member' },
  credit_amount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0, comment: 'Amount paid by member' },
  balance: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0, comment: 'Running balance (positive = due)' },
  reference_id: { type: DataTypes.INTEGER, comment: 'bill_id or payment_id' },
  reference_type: { type: DataTypes.STRING(50), comment: 'bill or payment' },
  created_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'ledger_entries',
  updatedAt: false,
});

module.exports = LedgerEntry;
