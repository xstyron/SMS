const { Bill, Payment, Flat, Member, LedgerEntry, Wing } = require('../models');
const { success, error } = require('../utils/response');
const { Op, fn, col, literal } = require('sequelize');
const sequelize = require('../config/database');

const getSocietyDashboard = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;

    const totalFlats = await Flat.count({ where: { society_id: societyId, is_active: true } });
    const occupiedFlats = await Flat.count({ where: { society_id: societyId, occupancy_status: 'occupied' } });
    const totalMembers = await Member.count({ where: { society_id: societyId, is_active: true } });

    // This month billing
    const now = new Date();
    const thisMonth = now.getMonth() + 1;
    const thisYear = now.getFullYear();

    const thisMonthBills = await Bill.findAll({
      where: { society_id: societyId, billing_month: thisMonth, billing_year: thisYear },
      attributes: ['status', 'total_amount', 'amount_paid', 'outstanding_amount'],
    });

    const totalBilled = thisMonthBills.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const totalCollected = thisMonthBills.reduce((s, b) => s + parseFloat(b.amount_paid || 0), 0);
    const totalOutstanding = thisMonthBills.reduce((s, b) => s + parseFloat(b.outstanding_amount || 0), 0);
    const paidCount = thisMonthBills.filter(b => b.status === 'paid').length;
    const unpaidCount = thisMonthBills.filter(b => ['published', 'overdue'].includes(b.status)).length;
    const partialCount = thisMonthBills.filter(b => b.status === 'partially_paid').length;

    // Recent payments
    const recentPayments = await Payment.findAll({
      where: { society_id: societyId, status: 'active' },
      include: [
        { model: Flat, as: 'flat', attributes: ['flat_number'] },
        { model: Member, as: 'member', attributes: ['name'] },
      ],
      order: [['payment_date', 'DESC']],
      limit: 5,
    });

    // Overdue bills count
    const overdueCount = await Bill.count({
      where: {
        society_id: societyId,
        status: { [Op.in]: ['published', 'partially_paid'] },
        due_date: { [Op.lt]: new Date() },
      },
    });

    return success(res, {
      totalFlats, occupiedFlats, totalMembers,
      billing: { totalBilled, totalCollected, totalOutstanding, paidCount, unpaidCount, partialCount },
      overdueCount,
      recentPayments,
      currentMonth: thisMonth,
      currentYear: thisYear,
    });
  } catch (err) {
    console.error(err);
    return error(res, 'Dashboard fetch failed', 500);
  }
};

const getCollectionReport = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { billing_month, billing_year } = req.query;

    const where = { society_id: societyId };
    if (billing_month) where.billing_month = billing_month;
    if (billing_year) where.billing_year = billing_year;

    const bills = await Bill.findAll({
      where,
      include: [
        { model: Flat, as: 'flat', attributes: ['flat_number', 'flat_type'], include: [{ model: Wing, as: 'wing', attributes: ['name'] }] },
        { model: Member, as: 'member', attributes: ['name', 'mobile'] },
      ],
      order: [['billing_year', 'DESC'], ['billing_month', 'DESC'], [Flat, 'flat_number', 'ASC']],
    });

    const summary = {
      total_bills: bills.length,
      total_amount: bills.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0),
      total_collected: bills.reduce((s, b) => s + parseFloat(b.amount_paid || 0), 0),
      total_outstanding: bills.reduce((s, b) => s + parseFloat(b.outstanding_amount || 0), 0),
    };

    return success(res, { bills, summary });
  } catch (err) {
    return error(res, 'Failed to generate collection report', 500);
  }
};

const getOutstandingReport = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;

    const bills = await Bill.findAll({
      where: {
        society_id: societyId,
        outstanding_amount: { [Op.gt]: 0 },
        status: { [Op.in]: ['published', 'partially_paid', 'overdue'] },
      },
      include: [
        { model: Flat, as: 'flat', attributes: ['flat_number', 'flat_type'], include: [{ model: Wing, as: 'wing', attributes: ['name'] }] },
        { model: Member, as: 'member', attributes: ['name', 'mobile'] },
      ],
      order: [[Flat, 'flat_number', 'ASC']],
    });

    return success(res, { bills, total_outstanding: bills.reduce((s, b) => s + parseFloat(b.outstanding_amount || 0), 0) });
  } catch (err) {
    return error(res, 'Failed to generate outstanding report', 500);
  }
};

const getAgingReport = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const today = new Date();

    const overdueBills = await Bill.findAll({
      where: {
        society_id: societyId,
        outstanding_amount: { [Op.gt]: 0 },
        due_date: { [Op.lt]: today },
      },
      include: [
        { model: Flat, as: 'flat', attributes: ['flat_number'], include: [{ model: Wing, as: 'wing', attributes: ['name'] }] },
        { model: Member, as: 'member', attributes: ['name', 'mobile'] },
      ],
    });

    const aging = { '0_30': [], '31_60': [], '61_90': [], '90_plus': [] };

    for (const bill of overdueBills) {
      const daysOverdue = Math.floor((today - new Date(bill.due_date)) / (1000 * 60 * 60 * 24));
      const item = { ...bill.toJSON(), days_overdue: daysOverdue };
      if (daysOverdue <= 30) aging['0_30'].push(item);
      else if (daysOverdue <= 60) aging['31_60'].push(item);
      else if (daysOverdue <= 90) aging['61_90'].push(item);
      else aging['90_plus'].push(item);
    }

    const summary = {};
    for (const [key, bills] of Object.entries(aging)) {
      summary[key] = {
        count: bills.length,
        amount: bills.reduce((s, b) => s + parseFloat(b.outstanding_amount || 0), 0),
      };
    }

    return success(res, { aging, summary });
  } catch (err) {
    return error(res, 'Failed to generate aging report', 500);
  }
};

module.exports = { getSocietyDashboard, getCollectionReport, getOutstandingReport, getAgingReport };
