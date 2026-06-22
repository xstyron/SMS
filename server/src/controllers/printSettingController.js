const { PrintSetting } = require('../models');
const { success, error } = require('../utils/response');

const getPrintSettings = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    let settings = await PrintSetting.findOne({ where: { society_id: societyId } });
    
    // Auto-create default settings if they don't exist
    if (!settings) {
      settings = await PrintSetting.create({
        society_id: societyId,
        invoice_title: 'MAINTENANCE INVOICE',
        receipt_title: 'PAYMENT RECEIPT',
        header_note: '',
        footer_note: 'Thank you for your timely payment.',
        terms_conditions: '1. Payment is expected within 15 days of bill generation.\n2. Late fees will be applied as per society rules.',
        authorized_signatory_text: 'Authorized Signatory',
        show_registration_number: true,
      });
    }

    return success(res, settings, 'Print settings retrieved successfully');
  } catch (err) {
    console.error('Fetch print settings error:', err);
    return error(res, 'Failed to fetch print settings', 500);
  }
};

const updatePrintSettings = async (req, res) => {
  try {
    const societyId = req.tenantId || req.user.society_id;
    let settings = await PrintSetting.findOne({ where: { society_id: societyId } });

    if (!settings) {
      settings = await PrintSetting.create({ ...req.body, society_id: societyId, created_by: req.user.id });
    } else {
      await settings.update({ ...req.body, updated_by: req.user.id });
    }

    return success(res, settings, 'Print settings updated successfully');
  } catch (err) {
    console.error('Update print settings error:', err);
    return error(res, 'Failed to update print settings', 500);
  }
};

module.exports = { getPrintSettings, updatePrintSettings };
