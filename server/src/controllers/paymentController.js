const { Payment, Bill, Member, Flat, LedgerEntry, Wing, Society } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { generateReceiptNumber } = require('../utils/helpers');
const sequelize = require('../config/database');
const { Op } = require('sequelize');

const recordPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { flat_id, member_id, bill_id, payment_date, amount, payment_mode, reference_number, bank_name, notes } = req.body;

    // Verify flat belongs to society
    const flat = await Flat.findOne({ where: { id: flat_id, society_id: societyId } });
    if (!flat) return error(res, 'Flat not found', 404);

    // Count payments today for receipt number
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCount = await Payment.count({ where: { society_id: societyId, created_at: { [Op.gte]: todayStart } } });
    const receiptNumber = generateReceiptNumber(payment_date, todayCount + 1);

    const payment = await Payment.create({
      society_id: societyId, flat_id, member_id, bill_id: bill_id || null,
      receipt_number: receiptNumber, payment_date,
      amount: parseFloat(amount), payment_mode, reference_number, bank_name, notes,
      status: 'active', created_by: req.user.id,
    }, { transaction: t });

    // If linked to a specific bill, update bill amounts
    if (bill_id) {
      const bill = await Bill.findOne({ where: { id: bill_id, society_id: societyId }, transaction: t });
      if (bill) {
        const newAmountPaid = parseFloat(bill.amount_paid) + parseFloat(amount);
        const newOutstanding = parseFloat(bill.total_amount) - newAmountPaid;
        let newStatus = 'partially_paid';
        if (newOutstanding <= 0) newStatus = 'paid';
        else if (newOutstanding >= bill.total_amount) newStatus = 'published';
        await bill.update({
          amount_paid: newAmountPaid,
          outstanding_amount: Math.max(0, newOutstanding),
          status: newStatus,
          updated_by: req.user.id,
        }, { transaction: t });
      }
    }

    // Create ledger entry
    const lastLedger = await LedgerEntry.findOne({
      where: { society_id: societyId, flat_id },
      order: [['entry_date', 'DESC'], ['id', 'DESC']],
      transaction: t,
    });
    const currentBalance = lastLedger ? parseFloat(lastLedger.balance) : 0;
    const newBalance = parseFloat((currentBalance - parseFloat(amount)).toFixed(2));

    await LedgerEntry.create({
      society_id: societyId, flat_id, member_id: member_id || null,
      entry_date: payment_date,
      entry_type: 'payment',
      description: `Payment received - ${receiptNumber} via ${payment_mode}`,
      debit_amount: 0,
      credit_amount: parseFloat(amount),
      balance: newBalance,
      reference_id: payment.id,
      reference_type: 'payment',
      created_by: req.user.id,
    }, { transaction: t });

    await t.commit();
    return success(res, payment, 'Payment recorded successfully', 201);
  } catch (err) {
    await t.rollback();
    console.error('Payment error:', err);
    return error(res, 'Failed to record payment', 500);
  }
};

const getPayments = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 20, flat_id, payment_mode, from_date, to_date } = req.query;
    const offset = (page - 1) * limit;
    const where = { society_id: societyId, status: 'active' };
    if (flat_id) where.flat_id = flat_id;
    if (payment_mode) where.payment_mode = payment_mode;
    if (from_date && to_date) where.payment_date = { [Op.between]: [from_date, to_date] };

    if (req.user.role === 'member') {
      const member = await Member.findOne({ where: { user_id: req.user.id, society_id: societyId } });
      if (member) where.flat_id = member.flat_id;
    }

    const { count, rows } = await Payment.findAndCountAll({
      where,
      include: [
        { model: Flat, as: 'flat', attributes: ['id', 'flat_number'], include: [{ model: Wing, as: 'wing', attributes: ['id', 'name'] }] },
        { model: Member, as: 'member', attributes: ['id', 'name'] },
        { model: Bill, as: 'bill', attributes: ['id', 'bill_number', 'billing_month', 'billing_year'] },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['payment_date', 'DESC']],
    });
    return paginated(res, rows, count, page, limit);
  } catch (err) {
    return error(res, 'Failed to fetch payments', 500);
  }
};

const getPayment = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const payment = await Payment.findOne({
      where: { id: req.params.id, society_id: societyId },
      include: [
        { model: Flat, as: 'flat', include: [{ model: Wing, as: 'wing' }, { model: Society, as: 'society' }] },
        { model: Member, as: 'member' },
        { model: Bill, as: 'bill', include: [{ model: require('../models').BillItem, as: 'items' }] },
      ],
    });
    if (!payment) return error(res, 'Payment not found', 404);
    return success(res, payment);
  } catch (err) {
    return error(res, 'Failed to fetch payment', 500);
  }
};

const cancelPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const societyId = req.tenantId || req.user.society_id;
    const payment = await Payment.findOne({ where: { id: req.params.id, society_id: societyId }, transaction: t });
    if (!payment) return error(res, 'Payment not found', 404);
    if (payment.status === 'cancelled') return error(res, 'Payment already cancelled', 400);

    await payment.update({ status: 'cancelled', updated_by: req.user.id }, { transaction: t });

    // Reverse ledger entry
    const lastLedger = await LedgerEntry.findOne({
      where: { society_id: societyId, flat_id: payment.flat_id },
      order: [['entry_date', 'DESC'], ['id', 'DESC']],
      transaction: t,
    });
    const currentBalance = lastLedger ? parseFloat(lastLedger.balance) : 0;
    const newBalance = parseFloat((currentBalance + parseFloat(payment.amount)).toFixed(2));

    await LedgerEntry.create({
      society_id: societyId, flat_id: payment.flat_id, member_id: payment.member_id,
      entry_date: new Date(),
      entry_type: 'adjustment',
      description: `Payment cancelled - ${payment.receipt_number}`,
      debit_amount: payment.amount,
      credit_amount: 0,
      balance: newBalance,
      reference_id: payment.id,
      reference_type: 'payment_cancel',
      created_by: req.user.id,
    }, { transaction: t });

    // Reverse bill amounts if bill-linked
    if (payment.bill_id) {
      const bill = await Bill.findByPk(payment.bill_id, { transaction: t });
      if (bill) {
        const newAmountPaid = Math.max(0, parseFloat(bill.amount_paid) - parseFloat(payment.amount));
        const newOutstanding = parseFloat(bill.total_amount) - newAmountPaid;
        await bill.update({
          amount_paid: newAmountPaid,
          outstanding_amount: newOutstanding,
          status: newAmountPaid <= 0 ? 'published' : 'partially_paid',
        }, { transaction: t });
      }
    }

    await t.commit();
    return success(res, {}, 'Payment cancelled');
  } catch (err) {
    await t.rollback();
    return error(res, 'Failed to cancel payment', 500);
  }
};

module.exports = { recordPayment, getPayments, getPayment, cancelPayment };
