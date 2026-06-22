'use strict';

const nodemailer = require('nodemailer');
const { EmailLog, EmailSetting, Society, Member, Bill, BillItem, Flat } = require('../models');

// ─── Transporter factory ─────────────────────────────────────────────────────
// Built fresh each call so env changes take effect without restart.
const createTransporter = () => {
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port,
    secure: port === 465,        // true for SSL (465), false for TLS (587)
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
    tls: { rejectUnauthorized: false }, // allows self-signed certs in dev
  });
};

// ─── Constants ───────────────────────────────────────────────────────────────
const MONTHS = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Escape HTML entities to safely embed text in HTML */
const escapeHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

/** Replace {{Placeholder}} tokens in a string with values from vars map */
const compileTemplate = (template, vars) => {
  if (!template) return '';
  return template.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    const val = vars[key.trim()];
    return val !== undefined && val !== null ? String(val) : '';
  });
};

// ─── HTML email builder ──────────────────────────────────────────────────────
const buildHtmlEmail = ({ society, member, flat, bill, billItems = [], settings, variables }) => {
  const senderName  = settings?.sender_name || society.name;
  const footerText  = settings?.footer || `This is an automated email from ${escapeHtml(society.name)}. Please do not reply.`;
  const rawBody     = settings?.bill_body ||
    `Dear {{MemberName}},\n\nYour maintenance bill for {{BillingMonth}} {{BillingYear}} has been generated.\n\nPlease log in to the member portal to view your detailed bill and make the payment on time.\n\nRegards,\n{{SocietyName}}`;

  const bodyText = compileTemplate(rawBody, variables);

  // ── Charge-item rows ────────────────────────────────────────────────────────
  const hasItems = Array.isArray(billItems) && billItems.length > 0;
  const itemRows = hasItems
    ? billItems.map(item => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;color:#374151;">${escapeHtml(item.charge_head_name || 'Charge')}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;color:#374151;">&#8377;${parseFloat(item.amount || 0).toLocaleString('en-IN')}</td>
        </tr>`).join('')
    : '';

  const previousBalance = parseFloat(bill.previous_balance || 0);
  const currentCharges  = parseFloat(bill.current_charges  || 0);
  const amountPaid      = parseFloat(bill.amount_paid      || 0);
  const outstanding     = parseFloat(bill.outstanding_amount || 0);

  const dueDateStr = bill.due_date
    ? new Date(bill.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    : 'N/A';

  // ── Member portal CTA ───────────────────────────────────────────────────────
  const portalUrl    = process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/member/bills` : null;
  const viewBillBtn  = portalUrl
    ? `<div style="text-align:center;margin:28px 0;">
        <a href="${portalUrl}" style="background:#4f46e5;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">
          View Bill &amp; Pay Online
        </a>
       </div>`
    : '';

  // ── Footer rows ─────────────────────────────────────────────────────────────
  const footerHtml = footerText
    .split('\n')
    .map(l => `<p style="margin:0;padding:2px 0;">${escapeHtml(l)}</p>`)
    .join('');

  // ── Body paragraphs ─────────────────────────────────────────────────────────
  const bodyParas = bodyText
    .split('\n')
    .map(l => `<p style="margin:0 0 6px;">${escapeHtml(l) || '&nbsp;'}</p>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0"
             style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;
                    box-shadow:0 2px 16px rgba(0,0,0,0.07);overflow:hidden;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%);padding:28px 32px;">
            <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">${escapeHtml(senderName)}</h1>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.8);font-size:13px;">
              Maintenance Bill &mdash; ${escapeHtml(MONTHS[bill.billing_month] || '')} ${escapeHtml(String(bill.billing_year))}
            </p>
          </td>
        </tr>

        <!-- Invoice Banner -->
        <tr>
          <td style="background:#eff6ff;border-bottom:1px solid #dbeafe;padding:14px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <p style="margin:0;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;">Invoice Number</p>
                  <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:#1e40af;font-family:monospace;">${escapeHtml(bill.bill_number)}</p>
                </td>
                <td style="text-align:right;">
                  <p style="margin:0;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;">Due Date</p>
                  <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#dc2626;">${escapeHtml(dueDateStr)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Member Info -->
        <tr>
          <td style="padding:24px 32px 0;">
            <table width="100%" cellpadding="0" cellspacing="0"
                   style="background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
              <tr>
                <td style="padding:14px 16px;">
                  <p style="margin:0;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Member Details</p>
                </td>
              </tr>
              <tr>
                <td style="padding:0 16px 14px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:4px 0;font-size:13px;color:#64748b;width:45%;">Member Name</td>
                      <td style="padding:4px 0;font-size:13px;color:#1e293b;font-weight:600;">${escapeHtml(member.name)}</td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;font-size:13px;color:#64748b;">Flat No.</td>
                      <td style="padding:4px 0;font-size:13px;color:#1e293b;font-weight:600;">${escapeHtml(flat?.flat_number || 'N/A')}</td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;font-size:13px;color:#64748b;">Billing Period</td>
                      <td style="padding:4px 0;font-size:13px;color:#1e293b;font-weight:600;">${escapeHtml(MONTHS[bill.billing_month] || '')} ${escapeHtml(String(bill.billing_year))}</td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;font-size:13px;color:#64748b;">Society</td>
                      <td style="padding:4px 0;font-size:13px;color:#1e293b;font-weight:600;">${escapeHtml(society.name)}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        ${hasItems ? `
        <!-- Charge Breakdown -->
        <tr>
          <td style="padding:20px 32px 0;">
            <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Charge Breakdown</p>
            <table width="100%" cellpadding="0" cellspacing="0"
                   style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th style="padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:600;">Description</th>
                  <th style="padding:10px 12px;text-align:right;font-size:12px;color:#64748b;font-weight:600;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
                ${previousBalance !== 0 ? `
                <tr>
                  <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-style:italic;">Previous Outstanding Balance</td>
                  <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;text-align:right;color:#ef4444;">&#8377;${previousBalance.toLocaleString('en-IN')}</td>
                </tr>` : ''}
              </tbody>
            </table>
          </td>
        </tr>` : ''}

        <!-- Amount Summary -->
        <tr>
          <td style="padding:20px 32px 0;">
            <table width="100%" cellpadding="0" cellspacing="0"
                   style="background:#fafafa;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
              <tr>
                <td style="padding:10px 16px;font-size:13px;color:#64748b;border-bottom:1px solid #f1f5f9;">Current Charges</td>
                <td style="padding:10px 16px;font-size:13px;text-align:right;color:#1e293b;font-weight:600;border-bottom:1px solid #f1f5f9;">&#8377;${currentCharges.toLocaleString('en-IN')}</td>
              </tr>
              ${amountPaid > 0 ? `
              <tr>
                <td style="padding:10px 16px;font-size:13px;color:#64748b;border-bottom:1px solid #f1f5f9;">Amount Paid</td>
                <td style="padding:10px 16px;font-size:13px;text-align:right;color:#16a34a;font-weight:600;border-bottom:1px solid #f1f5f9;">&#8722; &#8377;${amountPaid.toLocaleString('en-IN')}</td>
              </tr>` : ''}
              <tr style="background:#fef3c7;">
                <td style="padding:14px 16px;font-size:15px;font-weight:700;color:#b45309;">Total Outstanding</td>
                <td style="padding:14px 16px;font-size:18px;text-align:right;font-weight:700;color:#b45309;">&#8377;${outstanding.toLocaleString('en-IN')}</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body Message -->
        <tr>
          <td style="padding:24px 32px 0;font-size:14px;color:#374151;line-height:1.7;">
            ${bodyParas}
          </td>
        </tr>

        ${viewBillBtn ? `<tr><td style="padding:0 32px;">${viewBillBtn}</td></tr>` : ''}

        <!-- Footer -->
        <tr>
          <td style="padding:24px 32px;border-top:1px solid #f1f5f9;">
            <div style="font-size:12px;color:#94a3b8;line-height:1.7;">
              ${footerHtml}
            </div>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// ─── Core send function ──────────────────────────────────────────────────────
/**
 * Send a bill email for a given billId.
 *
 * @param {number}  societyId     - Tenant society ID (multi-tenant guard)
 * @param {number}  billId        - ID of the Bill to email
 * @param {object|null} customConfig - Pre-fetched EmailSetting row (optional, avoids extra query)
 * @param {object}  options
 * @param {boolean} options.allowResend - true = send even if already sent before (default: false)
 * @returns {boolean}
 */
const sendBillEmail = async (societyId, billId, customConfig = null, options = {}) => {
  const { allowResend = false } = options;

  try {
    // ── 1. Load bill with all required associations ───────────────────────────
    const bill = await Bill.findOne({
      where: { id: billId, society_id: societyId },
      include: [
        { model: Society,  as: 'society' },
        // paranoid:false ensures soft-deleted members are still loaded so we can
        // log a proper "no email" reason rather than silently skip with null member.
        { model: Member,   as: 'member',  paranoid: false },
        { model: Flat,     as: 'flat' },
        { model: BillItem, as: 'items' },
      ],
    });

    if (!bill) {
      console.warn(`[Email] Bill ${billId} not found for society ${societyId}. Skipping.`);
      return false;
    }

    // ── 2. Guard: member missing or has no email ─────────────────────────────
    if (!bill.member || !bill.member.email || bill.member.email.trim() === '') {
      const reason = !bill.member
        ? 'No member linked to this bill.'
        : 'Member has no email address configured.';

      console.warn(`[Email] Skipping bill ${billId}: ${reason}`);

      // Log it so admin can see in the Email Logs tab
      await EmailLog.create({
        society_id:      societyId,
        member_id:       bill.member_id,     // may be null — that's OK (allowNull)
        bill_id:         bill.id,
        type:            'bill',
        recipient_email: bill.member?.email || 'MISSING',
        status:          'failed',
        error_message:   reason,
      });
      return false;
    }

    // ── 3. Duplicate guard — skip if already successfully sent ───────────────
    if (!allowResend) {
      const alreadySent = await EmailLog.findOne({
        where: { bill_id: billId, society_id: societyId, status: 'sent' },
      });
      if (alreadySent) {
        console.log(`[Email] Bill ${billId} already sent to ${bill.member.email}. Skipping duplicate.`);
        return true; // not an error — intentional skip
      }
    }

    // ── 4. Load email settings ───────────────────────────────────────────────
    const emailSetting = customConfig
      || await EmailSetting.findOne({ where: { society_id: societyId } });

    // ── 5. Build template variables ──────────────────────────────────────────
    const variables = {
      MemberName:       bill.member.name,
      FlatNumber:       bill.flat?.flat_number || '',
      BillingMonth:     MONTHS[bill.billing_month] || '',
      BillingYear:      String(bill.billing_year),
      BillNumber:       bill.bill_number,
      TotalAmount:      `\u20B9${parseFloat(bill.total_amount      || 0).toLocaleString('en-IN')}`,
      OutstandingAmount:`\u20B9${parseFloat(bill.outstanding_amount || 0).toLocaleString('en-IN')}`,
      DueDate:          bill.due_date
        ? new Date(bill.due_date).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'long', year: 'numeric',
          })
        : 'N/A',
      SocietyName: bill.society.name,
      PaymentUrl:  process.env.FRONTEND_URL
        ? `${process.env.FRONTEND_URL}/member/bills`
        : 'http://localhost:5173/member/bills',
    };

    // ── 6. Compile subject ───────────────────────────────────────────────────
    const rawSubject   = emailSetting?.bill_subject || 'Maintenance Bill - {{BillingMonth}} {{BillingYear}}';
    const finalSubject = compileTemplate(rawSubject, variables);

    // ── 7. Build HTML + plain-text bodies ────────────────────────────────────
    const htmlBody = buildHtmlEmail({
      society:   bill.society,
      member:    bill.member,
      flat:      bill.flat,
      bill,
      billItems: bill.items || [],
      settings:  emailSetting,
      variables,
    });

    const rawBody    = emailSetting?.bill_body ||
      'Dear {{MemberName}},\n\nYour maintenance bill for {{BillingMonth}} {{BillingYear}} is ready.\n\nInvoice No     : {{BillNumber}}\nFlat No        : {{FlatNumber}}\nTotal Payable  : {{TotalAmount}}\nOutstanding    : {{OutstandingAmount}}\nDue Date       : {{DueDate}}\n\nView Bill Online: {{PaymentUrl}}\n\nRegards,\n{{SocietyName}}';
    const plainText  = compileTemplate(rawBody, variables)
      + (emailSetting?.footer ? `\n\n${emailSetting.footer}` : '');

    // ── 8. Create EmailLog entry as 'pending' ────────────────────────────────
    const logEntry = await EmailLog.create({
      society_id:      societyId,
      member_id:       bill.member_id,
      bill_id:         bill.id,
      type:            'bill',
      recipient_email: bill.member.email,
      subject:         finalSubject,
      status:          'pending',
    });

    // ── 9. Attempt SMTP send ─────────────────────────────────────────────────
    try {
      const transporter = createTransporter();
      const fromName    = emailSetting?.sender_name || bill.society.name;
      const fromEmail   = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@societyms.com';

      await transporter.sendMail({
        from:    `"${fromName}" <${fromEmail}>`,
        to:      bill.member.email,
        subject: finalSubject,
        text:    plainText,
        html:    htmlBody,
      });

      await logEntry.update({ status: 'sent', sent_at: new Date() });
      console.log(`[Email] ✓ Sent ${bill.bill_number} → ${bill.member.email}`);
      return true;

    } catch (smtpErr) {
      // SMTP failure must NOT crash the publish flow — log cleanly and continue.
      console.error(`[Email] ✗ SMTP error for bill ${billId}:`, smtpErr.message);
      await logEntry.update({ status: 'failed', error_message: smtpErr.message });
      return false;
    }

  } catch (outerErr) {
    // Unexpected error (DB, model, etc.) — must never bubble up to publish endpoint.
    console.error(`[Email] Unexpected error processing bill ${billId}:`, outerErr);
    return false;
  }
};

// ─── SMTP connectivity test ──────────────────────────────────────────────────
/** Verifies SMTP connection. Returns { ok: true } or { ok: false, error: string } */
const testSmtpConnection = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

module.exports = {
  sendBillEmail,
  compileTemplate,
  testSmtpConnection,
  MONTHS,
};
