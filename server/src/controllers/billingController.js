const { BillingTemplate, BillingTemplateItem, ChargeHead, Flat, Member, Bill, BillItem, LedgerEntry, Wing, Society } = require('../models');
const { success, error, paginated } = require('../utils/response');
const { generateBillNumber, addDays } = require('../utils/helpers');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

// ─── Billing Templates ───────────────────────────────────────────────────────

const getTemplates = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const templates = await BillingTemplate.findAll({
      where: { society_id: societyId },
      include: [{ model: BillingTemplateItem, as: 'items', include: [{ model: ChargeHead, as: 'chargeHead' }] }],
      order: [['billing_year', 'DESC'], ['billing_month', 'DESC']],
    });
    return success(res, templates);
  } catch (err) {
    return error(res, 'Failed to fetch templates', 500);
  }
};

const createTemplate = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { name, billing_month, billing_year, due_date, notes, items } = req.body;

    const existing = await BillingTemplate.findOne({ where: { society_id: societyId, billing_month, billing_year } });
    if (existing) return error(res, `A billing template for this month already exists`, 409);

    const template = await BillingTemplate.create({
      society_id: societyId, name, billing_month, billing_year, due_date, notes,
      status: 'draft', created_by: req.user.id,
    });

    if (items && items.length > 0) {
      const templateItems = items.map((item, idx) => ({
        template_id: template.id,
        charge_head_id: item.charge_head_id,
        charge_type: item.charge_type,
        amount: item.amount,
        display_order: idx + 1,
      }));
      await BillingTemplateItem.bulkCreate(templateItems);
    }

    const fullTemplate = await BillingTemplate.findByPk(template.id, {
      include: [{ model: BillingTemplateItem, as: 'items', include: [{ model: ChargeHead, as: 'chargeHead' }] }],
    });

    return success(res, fullTemplate, 'Billing template created', 201);
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to create template', 500);
  }
};

const updateTemplate = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const template = await BillingTemplate.findOne({ where: { id: req.params.id, society_id: societyId, status: 'draft' } });
    if (!template) return error(res, 'Template not found or already published', 404);

    const { name, billing_month, billing_year, due_date, notes, items } = req.body;
    await template.update({ name, billing_month, billing_year, due_date, notes, updated_by: req.user.id });

    if (items) {
      await BillingTemplateItem.destroy({ where: { template_id: template.id } });
      const templateItems = items.map((item, idx) => ({
        template_id: template.id, charge_head_id: item.charge_head_id,
        charge_type: item.charge_type, amount: item.amount, display_order: idx + 1,
      }));
      await BillingTemplateItem.bulkCreate(templateItems);
    }

    return success(res, template, 'Template updated');
  } catch (err) {
    return error(res, 'Failed to update template', 500);
  }
};

// ─── Bill Generation Engine ───────────────────────────────────────────────────

/**
 * Core billing engine: calculates charge amount for a flat based on charge type
 */
const calculateCharge = (item, flat) => {
  const rate = parseFloat(item.amount) || 0;
  switch (item.charge_type) {
    case 'fixed':
    case 'recurring':
    case 'one_time':
      return { quantity: 1, rate, amount: rate };
    case 'area_based':
      const area = parseFloat(flat.area_sqft) || 0;
      return { quantity: area, rate, amount: parseFloat((area * rate).toFixed(2)) };
    case 'quantity_based':
      const vehicles = (parseInt(flat.num_two_wheelers) || 0) + (parseInt(flat.num_four_wheelers) || 0);
      return { quantity: vehicles, rate, amount: parseFloat((vehicles * rate).toFixed(2)) };
    default:
      return { quantity: 1, rate, amount: rate };
  }
};

/**
 * Generate bills for all (or selected) flats from a template
 */
const generateBills = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { template_id, flat_ids } = req.body;

    const template = await BillingTemplate.findOne({
      where: { id: template_id, society_id: societyId },
      include: [{ model: BillingTemplateItem, as: 'items' }],
    });
    if (!template) return error(res, 'Template not found', 404);

    // Get flats to bill
    const flatWhere = { society_id: societyId, is_active: true };
    if (flat_ids && flat_ids.length > 0) flatWhere.id = { [Op.in]: flat_ids };

    const flats = await Flat.findAll({
      where: flatWhere,
      include: [{ model: Member, as: 'members', where: { is_primary: true }, required: false }],
    });

    // Count existing bills for sequence
    const existingBillCount = await Bill.count({
      where: { society_id: societyId, billing_month: template.billing_month, billing_year: template.billing_year },
    });

    const createdBills = [];
    let seq = existingBillCount + 1;

    for (const flat of flats) {
      // Skip if bill already exists for this flat/month
      const existingBill = await Bill.findOne({
        where: { society_id: societyId, flat_id: flat.id, billing_month: template.billing_month, billing_year: template.billing_year },
        transaction: t,
      });
      if (existingBill) continue;

      // Get previous balance from ledger
      const lastLedger = await LedgerEntry.findOne({
        where: { society_id: societyId, flat_id: flat.id },
        order: [['entry_date', 'DESC'], ['id', 'DESC']],
        transaction: t,
      });
      const previousBalance = lastLedger ? parseFloat(lastLedger.balance) : parseFloat(flat.opening_balance) || 0;

      // Calculate bill items
      const billItems = [];
      let currentCharges = 0;

      for (const item of template.items) {
        const { quantity, rate, amount } = calculateCharge(item, flat);
        billItems.push({
          charge_head_id: item.charge_head_id,
          charge_head_name: item.charge_head_name || `Charge #${item.charge_head_id}`,
          charge_type: item.charge_type,
          quantity, rate, amount,
          tax_amount: 0,
          display_order: item.display_order,
        });
        currentCharges += amount;
      }

      const totalAmount = parseFloat((previousBalance + currentCharges).toFixed(2));
      const primaryMember = flat.members && flat.members[0];

      const bill = await Bill.create({
        society_id: societyId,
        flat_id: flat.id,
        member_id: primaryMember ? primaryMember.id : null,
        template_id: template.id,
        bill_number: generateBillNumber(societyId, template.billing_month, template.billing_year, seq++),
        billing_month: template.billing_month,
        billing_year: template.billing_year,
        bill_date: new Date(),
        due_date: template.due_date,
        previous_balance: previousBalance,
        current_charges: parseFloat(currentCharges.toFixed(2)),
        total_amount: totalAmount,
        amount_paid: 0,
        outstanding_amount: totalAmount,
        status: 'draft',
        created_by: req.user.id,
      }, { transaction: t });

      // Enrich bill items with name from charge heads
      const chargeHeadIds = billItems.map(bi => bi.charge_head_id);
      const chargeHeads = await ChargeHead.findAll({ where: { id: { [Op.in]: chargeHeadIds } }, transaction: t });
      const chMap = {};
      chargeHeads.forEach(ch => { chMap[ch.id] = ch.name; });

      const enrichedItems = billItems.map(bi => ({ ...bi, bill_id: bill.id, charge_head_name: chMap[bi.charge_head_id] || bi.charge_head_name }));
      await BillItem.bulkCreate(enrichedItems, { transaction: t });

      createdBills.push(bill);
    }

    await t.commit();
    return success(res, { bills_generated: createdBills.length }, `${createdBills.length} bills generated successfully`);
  } catch (err) {
    await t.rollback();
    console.error('Bill generation error:', err);
    return error(res, 'Failed to generate bills', 500);
  }
};

/**
 * Publish bills (draft -> published) - makes them visible to members
 */
const publishBills = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { template_id } = req.body;

    const template = await BillingTemplate.findOne({ where: { id: template_id, society_id: societyId } });
    if (!template) return error(res, 'Template not found', 404);

    // ── Step 1: Find only the DRAFT bills that are about to be published ─────
    // We track these IDs so we only email the newly published ones, not old ones.
    const draftBills = await Bill.findAll({
      where: { template_id, society_id: societyId, status: 'draft' },
      attributes: ['id'],
      transaction: t,
    });
    const newlyPublishedIds = draftBills.map(b => b.id);

    // ── Step 2: Publish the draft bills ─────────────────────────────────────
    const [updatedCount] = await Bill.update(
      { status: 'published', published_at: new Date(), updated_by: req.user.id },
      { where: { template_id, society_id: societyId, status: 'draft' }, transaction: t }
    );

    // ── Step 3: Update template status ──────────────────────────────────────
    await template.update({ status: 'published', published_at: new Date() }, { transaction: t });

    // ── Step 4: Create ledger entries for ALL published bills (idempotent) ───
    const publishedBills = await Bill.findAll({
      where: { template_id, society_id: societyId, status: 'published' },
      transaction: t,
    });

    for (const bill of publishedBills) {
      const existingEntry = await LedgerEntry.findOne({
        where: { reference_id: bill.id, reference_type: 'bill' },
        transaction: t,
      });
      if (existingEntry) continue;

      const lastLedger = await LedgerEntry.findOne({
        where: { society_id: societyId, flat_id: bill.flat_id },
        order: [['entry_date', 'DESC'], ['id', 'DESC']],
        transaction: t,
      });
      const runningBalance = lastLedger ? parseFloat(lastLedger.balance) : 0;
      const newBalance = parseFloat((runningBalance + parseFloat(bill.current_charges)).toFixed(2));

      await LedgerEntry.create({
        society_id:   societyId,
        flat_id:      bill.flat_id,
        member_id:    bill.member_id,
        entry_date:   bill.bill_date || new Date(),
        entry_type:   'bill',
        description:  `Bill for ${bill.billing_month}/${bill.billing_year} - ${bill.bill_number}`,
        debit_amount: bill.current_charges,
        credit_amount: 0,
        balance:      newBalance,
        reference_id: bill.id,
        reference_type: 'bill',
        created_by:   req.user.id,
      }, { transaction: t });
    }

    await t.commit();

    // ── Step 5: Send HTTP response FIRST, then fire emails asynchronously ────
    // This ensures billing publish never fails due to email issues.
    // Only email the NEWLY published bills (not all historical ones).
    res.json({ success: true, data: { bills_published: updatedCount }, message: `${updatedCount} bills published successfully` });

    if (newlyPublishedIds.length > 0) {
      const { sendBillEmail } = require('../utils/emailService');
      const { EmailSetting } = require('../models');

      EmailSetting.findOne({ where: { society_id: societyId } })
        .then(async (emailConfig) => {
          console.log(`[Email] Queuing emails for ${newlyPublishedIds.length} newly published bill(s)...`);
          for (const billId of newlyPublishedIds) {
            try {
              await sendBillEmail(societyId, billId, emailConfig, { allowResend: false });
            } catch (e) {
              // Each failure is isolated — one bad email never blocks the rest.
              console.error(`[Email] Failed to process bill ${billId}:`, e.message);
            }
          }
          console.log(`[Email] Done processing email queue for template ${template_id}.`);
        })
        .catch(e => console.error('[Email] Failed to fetch email settings for queue:', e.message));
    }

  } catch (err) {
    await t.rollback();
    console.error('Publish bills error:', err);
    return error(res, 'Failed to publish bills', 500);
  }
};

// ─── Bills CRUD ───────────────────────────────────────────────────────────────

const getBills = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { page = 1, limit = 20, status, billing_month, billing_year, flat_id } = req.query;
    const offset = (page - 1) * limit;
    const where = { society_id: societyId };
    if (status) where.status = status;
    if (billing_month) where.billing_month = billing_month;
    if (billing_year) where.billing_year = billing_year;
    if (flat_id) where.flat_id = flat_id;

    // Members only see their own bills
    if (req.user.role === 'member') {
      const member = await Member.findOne({ where: { user_id: req.user.id, society_id: societyId } });
      if (member) where.flat_id = member.flat_id;
    }

    const { count, rows } = await Bill.findAndCountAll({
      where,
      include: [
        { model: Flat, as: 'flat', attributes: ['id', 'flat_number', 'flat_type', 'area_sqft'], include: [{ model: Wing, as: 'wing', attributes: ['id', 'name'] }] },
        { model: Member, as: 'member', attributes: ['id', 'name', 'mobile'] },
        { model: BillItem, as: 'items' },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['billing_year', 'DESC'], ['billing_month', 'DESC']],
    });
    return paginated(res, rows, count, page, limit);
  } catch (err) {
    console.error(err);
    return error(res, 'Failed to fetch bills', 500);
  }
};

const getBill = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const where = { id: req.params.id, society_id: societyId };

    const bill = await Bill.findOne({
      where,
      include: [
        { model: Flat, as: 'flat', include: [{ model: Wing, as: 'wing' }, { model: Society, as: 'society' }] },
        { model: Member, as: 'member' },
        { model: BillItem, as: 'items', order: [['display_order', 'ASC']] },
        { model: BillingTemplate, as: 'template' },
      ],
    });
    if (!bill) return error(res, 'Bill not found', 404);
    return success(res, bill);
  } catch (err) {
    return error(res, 'Failed to fetch bill', 500);
  }
};

const applyLateFee = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    const { id } = req.params;
    const { late_fee_amount } = req.body;

    const bill = await Bill.findOne({ where: { id, society_id: societyId } });
    if (!bill) return error(res, 'Bill not found', 404);

    const newTotal = parseFloat(bill.total_amount) + parseFloat(late_fee_amount);
    const newOutstanding = parseFloat(bill.outstanding_amount) + parseFloat(late_fee_amount);

    await bill.update({
      late_fee: parseFloat(bill.late_fee) + parseFloat(late_fee_amount),
      total_amount: newTotal,
      outstanding_amount: newOutstanding,
      updated_by: req.user.id,
    });

    return success(res, bill, 'Late fee applied');
  } catch (err) {
    return error(res, 'Failed to apply late fee', 500);
  }
};

module.exports = { getTemplates, createTemplate, updateTemplate, generateBills, publishBills, getBills, getBill, applyLateFee };
