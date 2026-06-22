const { v4: uuidv4 } = require('uuid');

/**
 * Generate a sequential bill number: BILL-YYYYMM-XXXX
 */
const generateBillNumber = (societyId, month, year, sequence) => {
  const monthStr = String(month).padStart(2, '0');
  const seqStr = String(sequence).padStart(4, '0');
  return `BILL-${year}${monthStr}-${seqStr}`;
};

/**
 * Generate a receipt number: RCP-YYYYMMDD-XXXX
 */
const generateReceiptNumber = (date, sequence) => {
  const d = new Date(date);
  const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const seqStr = String(sequence).padStart(4, '0');
  return `RCP-${dateStr}-${seqStr}`;
};

/**
 * Get month name from number
 */
const getMonthName = (month) => {
  const months = ['', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return months[month] || '';
};

/**
 * Format currency in INR
 */
const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);
};

/**
 * Add days to a date
 */
const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

module.exports = { generateBillNumber, generateReceiptNumber, getMonthName, formatINR, addDays };
