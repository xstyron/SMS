const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { tenantMiddleware } = require('../middleware/tenant');
const { getWings, createWing, updateWing, deleteWing } = require('../controllers/wingController');
const { getFlats, getFlat, createFlat, updateFlat, deleteFlat } = require('../controllers/flatController');
const { getMembers, getMember, createMember, updateMember, deleteMember, assignLogin } = require('../controllers/memberController');
const { getChargeHeads, createChargeHead, updateChargeHead, deleteChargeHead } = require('../controllers/chargeHeadController');
const {
  getTemplates, createTemplate, updateTemplate, generateBills, publishBills, getBills, getBill, applyLateFee
} = require('../controllers/billingController');
const { recordPayment, getPayments, getPayment, cancelPayment } = require('../controllers/paymentController');
const { getFlatLedger, addManualEntry } = require('../controllers/ledgerController');
const { getNotices, createNotice, updateNotice, deleteNotice } = require('../controllers/noticeController');
const { getSocietyDashboard, getCollectionReport, getOutstandingReport, getAgingReport } = require('../controllers/reportController');
const { getMemberDashboard, getMemberBills, getMemberLedger } = require('../controllers/memberPortalController');

router.use(authenticate, tenantMiddleware);

// Dashboard
router.get('/dashboard', authorize('society_admin', 'member'), getSocietyDashboard);

// Profile / Settings
const { getSocietyProfile, updateSocietyProfile } = require('../controllers/societyController');
router.get('/profile', authorize('society_admin'), getSocietyProfile);
router.put('/profile', authorize('society_admin'), updateSocietyProfile);

// Wings - admin only
router.get('/wings', authorize('society_admin'), getWings);
router.post('/wings', authorize('society_admin'), createWing);
router.put('/wings/:id', authorize('society_admin'), updateWing);
router.delete('/wings/:id', authorize('society_admin'), deleteWing);

// Flats
router.get('/flats', authorize('society_admin'), getFlats);
router.get('/flats/:id', authorize('society_admin'), getFlat);
router.post('/flats', authorize('society_admin'), createFlat);
router.put('/flats/:id', authorize('society_admin'), updateFlat);
router.delete('/flats/:id', authorize('society_admin'), deleteFlat);

// Members
router.get('/members', authorize('society_admin'), getMembers);
router.get('/members/:id', authorize('society_admin', 'member'), getMember);
router.post('/members', authorize('society_admin'), createMember);
router.put('/members/:id', authorize('society_admin'), updateMember);
router.delete('/members/:id', authorize('society_admin'), deleteMember);
router.post('/members/:id/assign-login', authorize('society_admin'), assignLogin);

// Charge Heads
router.get('/charge-heads', authorize('society_admin'), getChargeHeads);
router.post('/charge-heads', authorize('society_admin'), createChargeHead);
router.put('/charge-heads/:id', authorize('society_admin'), updateChargeHead);
router.delete('/charge-heads/:id', authorize('society_admin'), deleteChargeHead);

// Billing Templates
router.get('/billing/templates', authorize('society_admin'), getTemplates);
router.post('/billing/templates', authorize('society_admin'), createTemplate);
router.put('/billing/templates/:id', authorize('society_admin'), updateTemplate);
router.post('/billing/generate', authorize('society_admin'), generateBills);
router.post('/billing/publish', authorize('society_admin'), publishBills);
router.put('/bills/:id/apply-late-fee', authorize('society_admin'), applyLateFee);

// Bills
router.get('/bills', authorize('society_admin', 'member'), getBills);
router.get('/bills/:id', authorize('society_admin', 'member'), getBill);

// Payments
router.get('/payments', authorize('society_admin', 'member'), getPayments);
router.get('/payments/:id', authorize('society_admin', 'member'), getPayment);
router.post('/payments', authorize('society_admin'), recordPayment);
router.patch('/payments/:id/cancel', authorize('society_admin'), cancelPayment);

// Ledger
router.get('/ledger/:flatId', authorize('society_admin', 'member'), getFlatLedger);
router.post('/ledger/manual-entry', authorize('society_admin'), addManualEntry);

// Notices
router.get('/notices', getNotices);
router.post('/notices', authorize('society_admin'), createNotice);
router.put('/notices/:id', authorize('society_admin'), updateNotice);
router.delete('/notices/:id', authorize('society_admin'), deleteNotice);

// Reports
router.get('/reports/collection', authorize('society_admin'), getCollectionReport);
router.get('/reports/outstanding', authorize('society_admin'), getOutstandingReport);
router.get('/reports/aging', authorize('society_admin'), getAgingReport);

// Print Settings
const { getPrintSettings, updatePrintSettings } = require('../controllers/printSettingController');
router.get('/settings/print', authorize('society_admin', 'member'), getPrintSettings);
router.put('/settings/print', authorize('society_admin'), updatePrintSettings);

// Email Settings & Logs
const {
  getEmailSettings, updateEmailSettings, testSmtp,
  getEmailLogs, resendEmail, sendBulkEmail,
  getBillEmailStatus, getEmailSummary
} = require('../controllers/emailController');
router.get('/settings/email', authorize('society_admin'), getEmailSettings);
router.put('/settings/email', authorize('society_admin'), updateEmailSettings);
router.post('/email/test-smtp', authorize('society_admin'), testSmtp);
router.get('/email-logs', authorize('society_admin'), getEmailLogs);
router.get('/email/summary', authorize('society_admin'), getEmailSummary);
router.post('/email/resend', authorize('society_admin'), resendEmail);
router.post('/email/send-bulk', authorize('society_admin'), sendBulkEmail);
router.get('/email/bill-status/:billId', authorize('society_admin'), getBillEmailStatus);

// Member Portal
router.get('/member/dashboard', authorize('member'), getMemberDashboard);
router.get('/member/bills', authorize('member'), getMemberBills);
router.get('/member/ledger', authorize('member'), getMemberLedger);

module.exports = router;
