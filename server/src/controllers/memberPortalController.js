const { Bill, Payment, Flat, Member, LedgerEntry, Wing, Notice } = require('../models');
const { success, error } = require('../utils/response');
const { Op } = require('sequelize');

const getMemberDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const societyId = req.user.society_id;

    // Find the member record for this user
    const member = await Member.findOne({
      where: { user_id: userId, society_id: societyId },
      include: [{ model: Flat, as: 'flat', include: [{ model: Wing, as: 'wing', attributes: ['name'] }] }],
    });

    if (!member) return error(res, 'Member profile not found', 404);

    const flatId = member.flat_id;

    // Bill summary
    const allBills = await Bill.findAll({
      where: { flat_id: flatId, society_id: societyId, status: { [Op.ne]: 'draft' } },
      attributes: ['id', 'status', 'total_amount', 'outstanding_amount', 'bill_number', 'billing_month', 'billing_year', 'due_date'],
      order: [['billing_year', 'DESC'], ['billing_month', 'DESC']],
    });

    const billSummary = {
      total: allBills.length,
      paid: allBills.filter(b => b.status === 'paid').length,
      pending: allBills.filter(b => ['published', 'partially_paid', 'overdue'].includes(b.status)).length,
      outstanding: allBills.reduce((s, b) => s + parseFloat(b.outstanding_amount || 0), 0),
    };

    const recentBills = allBills.slice(0, 5);

    // Recent notices
    const notices = await Notice.findAll({
      where: { society_id: societyId, is_published: true },
      order: [['publish_date', 'DESC']],
      limit: 3,
    });

    return success(res, { flat: member.flat, member, billSummary, recentBills, notices });
  } catch (err) {
    console.error(err);
    return error(res, 'Member dashboard fetch failed', 500);
  }
};

const getMemberBills = async (req, res) => {
  try {
    const userId = req.user.id;
    const societyId = req.user.society_id;

    const member = await Member.findOne({ where: { user_id: userId, society_id: societyId } });
    if (!member) return error(res, 'Member not found', 404);

    const bills = await Bill.findAll({
      where: { flat_id: member.flat_id, society_id: societyId, status: { [Op.ne]: 'draft' } },
      order: [['billing_year', 'DESC'], ['billing_month', 'DESC']],
    });

    return success(res, bills);
  } catch (err) {
    return error(res, 'Failed to fetch bills', 500);
  }
};

const getMemberLedger = async (req, res) => {
  try {
    const userId = req.user.id;
    const societyId = req.user.society_id;

    const member = await Member.findOne({ where: { user_id: userId, society_id: societyId } });
    if (!member) return error(res, 'Member not found', 404);

    const entries = await LedgerEntry.findAll({
      where: { flat_id: member.flat_id, society_id: societyId },
      order: [['entry_date', 'ASC'], ['id', 'ASC']],
    });

    const totalDebit = entries.reduce((s, e) => s + parseFloat(e.debit_amount || 0), 0);
    const totalCredit = entries.reduce((s, e) => s + parseFloat(e.credit_amount || 0), 0);
    const closingBalance = entries.length > 0 ? parseFloat(entries[entries.length - 1].balance || 0) : 0;

    return success(res, { entries, summary: { totalDebit, totalCredit, closingBalance } });
  } catch (err) {
    return error(res, 'Failed to fetch ledger', 500);
  }
};

module.exports = { getMemberDashboard, getMemberBills, getMemberLedger };
