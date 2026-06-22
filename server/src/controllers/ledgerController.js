const { LedgerEntry, Flat, Member, Wing } = require('../models');
const { success, error } = require('../utils/response');
const { Op } = require('sequelize');

const getFlatLedger = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    let flatId = req.params.flatId;

    // Members can only see their own flat ledger
    if (req.user.role === 'member') {
      const member = await Member.findOne({ where: { user_id: req.user.id, society_id: societyId } });
      if (!member) return error(res, 'Member not found', 404);
      flatId = member.flat_id;
    }

    const flat = await Flat.findOne({ where: { id: flatId, society_id: societyId }, include: [{ model: Wing, as: 'wing' }] });
    if (!flat) return error(res, 'Flat not found', 404);

    const { from_date, to_date } = req.query;
    const where = { society_id: societyId, flat_id: flatId };
    if (from_date && to_date) where.entry_date = { [Op.between]: [from_date, to_date] };

    const entries = await LedgerEntry.findAll({
      where,
      order: [['entry_date', 'ASC'], ['id', 'ASC']],
    });

    const totalDebit = entries.reduce((sum, e) => sum + parseFloat(e.debit_amount), 0);
    const totalCredit = entries.reduce((sum, e) => sum + parseFloat(e.credit_amount), 0);
    const closingBalance = entries.length > 0 ? parseFloat(entries[entries.length - 1].balance) : 0;

    return success(res, { flat, entries, summary: { totalDebit, totalCredit, closingBalance } });
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to fetch ledger', 500);
  }
};

const addManualEntry = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { flat_id, member_id, entry_date, entry_type, description, debit_amount, credit_amount } = req.body;

    const flat = await Flat.findOne({ where: { id: flat_id, society_id: societyId } });
    if (!flat) return error(res, 'Flat not found', 404);

    const lastLedger = await LedgerEntry.findOne({
      where: { society_id: societyId, flat_id },
      order: [['entry_date', 'DESC'], ['id', 'DESC']],
    });
    const currentBalance = lastLedger ? parseFloat(lastLedger.balance) : parseFloat(flat.opening_balance) || 0;
    const newBalance = parseFloat((currentBalance + parseFloat(debit_amount || 0) - parseFloat(credit_amount || 0)).toFixed(2));

    const entry = await LedgerEntry.create({
      society_id: societyId, flat_id, member_id: member_id || null,
      entry_date, entry_type: entry_type || 'adjustment', description,
      debit_amount: parseFloat(debit_amount) || 0,
      credit_amount: parseFloat(credit_amount) || 0,
      balance: newBalance,
      created_by: req.user.id,
    });

    return success(res, entry, 'Ledger entry added', 201);
  } catch (err) {
    return error(res, 'Failed to add ledger entry', 500);
  }
};

module.exports = { getFlatLedger, addManualEntry };
