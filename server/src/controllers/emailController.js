'use strict';

const { EmailSetting, EmailLog, Bill, Member, Flat, Wing } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { sendBillEmail, testSmtpConnection } = require('../utils/emailService');
const { Op } = require('sequelize');

// ─── Email Settings ───────────────────────────────────────────────────────────

const getEmailSettings = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    let settings = await EmailSetting.findOne({ where: { society_id: societyId } });
    if (!settings) {
      settings = await EmailSetting.create({ society_id: societyId });
    }
    return success(res, settings);
  } catch (err) {
    console.error('getEmailSettings error:', err);
    return error(res, 'Failed to fetch email settings', 500);
  }
};

const updateEmailSettings = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { sender_name, bill_subject, bill_body, footer } = req.body;

    let settings = await EmailSetting.findOne({ where: { society_id: societyId } });
    if (settings) {
      await settings.update({ sender_name, bill_subject, bill_body, footer });
    } else {
      settings = await EmailSetting.create({ society_id: societyId, sender_name, bill_subject, bill_body, footer });
    }
    return success(res, settings, 'Email settings updated successfully');
  } catch (err) {
    console.error('updateEmailSettings error:', err);
    return error(res, 'Failed to update email settings', 500);
  }
};

// ─── SMTP Test ────────────────────────────────────────────────────────────────

const testSmtp = async (req, res) => {
  try {
    const result = await testSmtpConnection();
    if (result.ok) {
      return success(res, null, 'SMTP connection successful ✓');
    } else {
      return error(res, `SMTP connection failed: ${result.error}`, 422);
    }
  } catch (err) {
    return error(res, 'SMTP test encountered an unexpected error', 500);
  }
};

// ─── Email Logs ───────────────────────────────────────────────────────────────

const getEmailLogs = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 20, bill_id, status, member_id, billing_month, billing_year } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { society_id: societyId };
    if (bill_id) where.bill_id = bill_id;
    if (status) where.status = status;
    if (member_id) where.member_id = member_id;

    // Filter by billing period requires joining Bill
    const billWhere = {};
    if (billing_month) billWhere.billing_month = billing_month;
    if (billing_year) billWhere.billing_year = billing_year;
    const hasBillFilter = Object.keys(billWhere).length > 0;

    const { count, rows } = await EmailLog.findAndCountAll({
      where,
      include: [
        {
          model: Member,
          as: 'member',
          attributes: ['id', 'name', 'email'],
        },
        {
          model: Bill,
          as: 'bill',
          attributes: ['id', 'bill_number', 'billing_month', 'billing_year', 'total_amount', 'outstanding_amount'],
          ...(hasBillFilter ? { where: billWhere, required: true } : { required: false }),
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    });

    const meta = {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(count / parseInt(limit)),
    };

    return res.json({ success: true, data: rows, meta });
  } catch (err) {
    console.error('getEmailLogs error:', err);
    return error(res, 'Failed to fetch email logs', 500);
  }
};

// ─── Resend / Send Emails ─────────────────────────────────────────────────────

/**
 * POST /society/email/resend
 * Body: { bill_ids: [1,2,3] }
 * Re-sends (allowing resend regardless of prior status) for the given bill IDs.
 */
const resendEmail = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { bill_ids } = req.body;

    if (!bill_ids || !Array.isArray(bill_ids) || bill_ids.length === 0) {
      return error(res, 'No bills selected for email resend', 400);
    }

    // Validate all bills belong to this society
    const billCount = await Bill.count({
      where: { id: { [Op.in]: bill_ids }, society_id: societyId },
    });
    if (billCount !== bill_ids.length) {
      return error(res, 'One or more bill IDs are invalid', 403);
    }

    const emailConfig = await EmailSetting.findOne({ where: { society_id: societyId } });

    // Fire in background — don't block the HTTP response
    let queued = 0;
    for (const id of bill_ids) {
      sendBillEmail(societyId, id, emailConfig, { allowResend: true })
        .catch(e => console.error(`Resend failed for bill ${id}:`, e));
      queued++;
    }

    return success(res, { queued }, `${queued} email(s) queued for sending`);
  } catch (err) {
    console.error('resendEmail error:', err);
    return error(res, 'Failed to queue emails for resend', 500);
  }
};

/**
 * POST /society/email/send-bulk
 * Body: { template_id, billing_month, billing_year }
 * Sends to all PUBLISHED bills of a template/period that haven't been sent yet.
 */
const sendBulkEmail = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { template_id, billing_month, billing_year } = req.body;

    if (!billing_month || !billing_year) {
      return error(res, 'billing_month and billing_year are required', 400);
    }

    const billWhere = { society_id: societyId, status: { [Op.in]: ['published', 'overdue', 'partially_paid'] } };
    if (template_id) billWhere.template_id = template_id;
    if (billing_month) billWhere.billing_month = billing_month;
    if (billing_year) billWhere.billing_year = billing_year;

    const bills = await Bill.findAll({ where: billWhere, attributes: ['id'] });
    if (!bills.length) return error(res, 'No published bills found for the given period', 404);

    const emailConfig = await EmailSetting.findOne({ where: { society_id: societyId } });
    let queued = 0;

    for (const bill of bills) {
      // allowResend: false — skip already sent
      sendBillEmail(societyId, bill.id, emailConfig, { allowResend: false })
        .catch(e => console.error(`Bulk send failed for bill ${bill.id}:`, e));
      queued++;
    }

    return success(res, { queued }, `${queued} email(s) queued (already sent ones are skipped)`);
  } catch (err) {
    console.error('sendBulkEmail error:', err);
    return error(res, 'Failed to queue bulk emails', 500);
  }
};

/**
 * GET /society/email/bill-status/:billId
 * Returns latest email log for a specific bill (for inline status display).
 */
const getBillEmailStatus = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { billId } = req.params;

    const log = await EmailLog.findOne({
      where: { bill_id: billId, society_id: societyId },
      order: [['createdAt', 'DESC']],
    });

    return success(res, log || null);
  } catch (err) {
    return error(res, 'Failed to fetch email status for bill', 500);
  }
};

/**
 * GET /society/email/summary
 * Returns aggregate send stats (sent, failed, pending) for dashboard widget.
 */
const getEmailSummary = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;

    const [sent, failed, pending] = await Promise.all([
      EmailLog.count({ where: { society_id: societyId, status: 'sent' } }),
      EmailLog.count({ where: { society_id: societyId, status: 'failed' } }),
      EmailLog.count({ where: { society_id: societyId, status: 'pending' } }),
    ]);

    return success(res, { sent, failed, pending, total: sent + failed + pending });
  } catch (err) {
    return error(res, 'Failed to fetch email summary', 500);
  }
};

module.exports = {
  getEmailSettings,
  updateEmailSettings,
  testSmtp,
  getEmailLogs,
  resendEmail,
  sendBulkEmail,
  getBillEmailStatus,
  getEmailSummary,
};
