/**
 * dbInit.js
 * ─────────────────────────────────────────────────────────────────
 * Runs automatically on server start (called from app.js).
 * Also runnable standalone:  node src/scripts/dbInit.js
 *
 * What it does:
 *  1. Connects to MySQL SERVER (no DB selected) and creates the
 *     database if it does not already exist.
 *  2. Reconnects with the target DB and syncs all Sequelize models.
 *  3. If the `users` table is empty → seeds full demo data.
 *     If data already exists → skips silently (idempotent).
 *
 * Works on Windows, Ubuntu, macOS — no OS-specific code.
 * ─────────────────────────────────────────────────────────────────
 */

'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const mysql2     = require('mysql2/promise');
const bcrypt     = require('bcryptjs');
const { Sequelize } = require('sequelize');

// ── Read env ──────────────────────────────────────────────────────────────────
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT || '3306', 10);
const DB_NAME = process.env.DB_NAME || 'society_management';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASS = process.env.DB_PASSWORD || '';

// ── Step 1: Ensure database exists ───────────────────────────────────────────
const ensureDatabaseExists = async () => {
  console.log(`\n🔧 Checking database "${DB_NAME}" on ${DB_HOST}:${DB_PORT}...`);

  // Connect WITHOUT specifying a database (so we can CREATE it)
  const conn = await mysql2.createConnection({
    host:     DB_HOST,
    port:     DB_PORT,
    user:     DB_USER,
    password: DB_PASS,
  });

  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`
       CHARACTER SET utf8mb4
       COLLATE utf8mb4_unicode_ci;`
    );
    console.log(`✅ Database "${DB_NAME}" is ready.`);
  } finally {
    await conn.end();
  }
};

// ── Step 2: Sync models ───────────────────────────────────────────────────────
const syncModels = async () => {
  // Re-require after DB creation so sequelize connects to the new DB
  const { sequelize } = require('../models');
  await sequelize.authenticate();
  console.log('✅ Database connection verified.');

  await sequelize.sync({ alter: true });
  console.log('✅ All models synchronised (tables created / altered).');

  return sequelize;
};

// ── Step 3: Seed demo data (only if empty) ────────────────────────────────────
const seedIfEmpty = async () => {
  const {
    User, Society, Wing, Flat, Member, ChargeHead, Notice,
  } = require('../models');

  const userCount = await User.count();
  if (userCount > 0) {
    console.log(`ℹ️  Database already has ${userCount} user(s). Skipping seed.`);
    return;
  }

  console.log('\n🌱 Empty database detected — seeding demo data...');

  const hash = (pw) => bcrypt.hash(pw, 12);

  // ── Super Admin ────────────────────────────────────────────────────────────
  const [superAdmin] = await User.findOrCreate({
    where: { mobile: '9999999999' },
    defaults: {
      name:           'Super Admin',
      email:          'superadmin@sms.com',
      mobile:         '9999999999',
      password_hash:  await hash('Admin@123'),
      role:           'super_admin',
      is_first_login: false,
      society_id:     null,
    },
  });
  console.log('  ✔ Super Admin created  (9999999999 / Admin@123)');

  // ── Society ────────────────────────────────────────────────────────────────
  const [society] = await Society.findOrCreate({
    where: { name: 'Sunshine Residency' },
    defaults: {
      name:                'Sunshine Residency',
      registration_number: 'MH/2018/REG/00123',
      address:             '12, Palm Boulevard, Andheri West',
      city:                'Mumbai',
      state:               'Maharashtra',
      pincode:             '400053',
      contact_mobile:      '9876543210',
      contact_email:       'admin@sunshineresidency.com',
      gst_number:          '27AABCU9603R1ZX',
      billing_cycle_day:   1,
      due_days:            15,
      late_fee_enabled:    true,
      late_fee_type:       'fixed',
      late_fee_amount:     200,
      status:              'active',
      created_by:          superAdmin.id,
    },
  });
  console.log(`  ✔ Society created: ${society.name}`);

  // ── Society Admin ──────────────────────────────────────────────────────────
  const [societyAdmin] = await User.findOrCreate({
    where: { mobile: '9876543210' },
    defaults: {
      society_id:     society.id,
      name:           'Ramesh Kumar',
      email:          'ramesh@sunshineresidency.com',
      mobile:         '9876543210',
      password_hash:  await hash('Admin@123'),
      role:           'society_admin',
      is_first_login: false,
      created_by:     superAdmin.id,
    },
  });
  console.log('  ✔ Society Admin created (9876543210 / Admin@123)');

  // ── Wings ──────────────────────────────────────────────────────────────────
  const [wingA] = await Wing.findOrCreate({
    where:    { society_id: society.id, name: 'Wing A' },
    defaults: { society_id: society.id, name: 'Wing A', description: 'Tower A - East Block', created_by: societyAdmin.id },
  });
  const [wingB] = await Wing.findOrCreate({
    where:    { society_id: society.id, name: 'Wing B' },
    defaults: { society_id: society.id, name: 'Wing B', description: 'Tower B - West Block', created_by: societyAdmin.id },
  });
  console.log('  ✔ Wings created: Wing A, Wing B');

  // ── Flats ──────────────────────────────────────────────────────────────────
  const flatsSpec = [
    { flat_number: 'A-101', floor: 1, flat_type: '2BHK', area_sqft: 950,  wing_id: wingA.id, ownership_status: 'owner',  num_four_wheelers: 1 },
    { flat_number: 'A-102', floor: 1, flat_type: '3BHK', area_sqft: 1200, wing_id: wingA.id, ownership_status: 'owner',  num_two_wheelers: 1, num_four_wheelers: 1 },
    { flat_number: 'A-201', floor: 2, flat_type: '2BHK', area_sqft: 950,  wing_id: wingA.id, ownership_status: 'tenant' },
    { flat_number: 'A-202', floor: 2, flat_type: '1BHK', area_sqft: 650,  wing_id: wingA.id, ownership_status: 'owner' },
    { flat_number: 'B-101', floor: 1, flat_type: '3BHK', area_sqft: 1350, wing_id: wingB.id, ownership_status: 'owner',  num_four_wheelers: 2 },
    { flat_number: 'B-102', floor: 1, flat_type: '2BHK', area_sqft: 980,  wing_id: wingB.id, ownership_status: 'tenant', num_two_wheelers: 1 },
  ];

  const createdFlats = [];
  for (const fd of flatsSpec) {
    const [flat] = await Flat.findOrCreate({
      where:    { society_id: society.id, flat_number: fd.flat_number, wing_id: fd.wing_id },
      defaults: { ...fd, society_id: society.id, opening_balance: 0, created_by: societyAdmin.id },
    });
    createdFlats.push(flat);
  }
  console.log(`  ✔ ${createdFlats.length} Flats created`);

  // ── Members ────────────────────────────────────────────────────────────────
  const membersSpec = [
    { flat: createdFlats[0], name: 'Suresh Mehta',  mobile: '9111111111', email: 'suresh@gmail.com', relation: 'owner'  },
    { flat: createdFlats[1], name: 'Priya Sharma',  mobile: '9222222222', email: 'priya@gmail.com',  relation: 'owner'  },
    { flat: createdFlats[2], name: 'Arun Patel',    mobile: '9333333333', email: 'arun@gmail.com',   relation: 'tenant' },
    { flat: createdFlats[3], name: 'Deepa Iyer',    mobile: '9444444444', email: 'deepa@gmail.com',  relation: 'owner'  },
    { flat: createdFlats[4], name: 'Vijay Nair',    mobile: '9555555555', email: 'vijay@gmail.com',  relation: 'owner'  },
    { flat: createdFlats[5], name: 'Anita Singh',   mobile: '9666666666', email: 'anita@gmail.com',  relation: 'tenant' },
  ];

  const memberPass = await hash('Member@123');
  for (const md of membersSpec) {
    const [userAccount] = await User.findOrCreate({
      where:    { mobile: md.mobile },
      defaults: {
        society_id:     society.id,
        name:           md.name,
        email:          md.email,
        mobile:         md.mobile,
        password_hash:  memberPass,
        role:           'member',
        is_first_login: true,
        created_by:     societyAdmin.id,
      },
    });
    await Member.findOrCreate({
      where:    { society_id: society.id, flat_id: md.flat.id, mobile: md.mobile },
      defaults: {
        society_id:  society.id,
        flat_id:     md.flat.id,
        user_id:     userAccount.id,
        name:        md.name,
        mobile:      md.mobile,
        email:       md.email,
        relation:    md.relation,
        is_primary:  true,
        is_active:   true,
        created_by:  societyAdmin.id,
      },
    });
  }
  console.log(`  ✔ ${membersSpec.length} Members created (password: Member@123)`);

  // ── Charge Heads ───────────────────────────────────────────────────────────
  const chargeHeads = [
    { name: 'Maintenance Charges', charge_type: 'area_based',     amount: 2.5,  is_mandatory: true,  display_order: 1  },
    { name: 'Sinking Fund',        charge_type: 'area_based',     amount: 0.5,  is_mandatory: true,  display_order: 2  },
    { name: 'Water Charges',       charge_type: 'fixed',          amount: 300,  is_mandatory: true,  display_order: 3  },
    { name: 'Common Electricity',  charge_type: 'fixed',          amount: 150,  is_mandatory: true,  display_order: 4  },
    { name: 'Security Charges',    charge_type: 'fixed',          amount: 200,  is_mandatory: true,  display_order: 5  },
    { name: 'Lift Maintenance',    charge_type: 'fixed',          amount: 100,  is_mandatory: true,  display_order: 6  },
    { name: 'Parking Charges',     charge_type: 'quantity_based', amount: 250,  is_mandatory: false, display_order: 7  },
    { name: 'Repair Fund',         charge_type: 'area_based',     amount: 0.25, is_mandatory: true,  display_order: 8  },
    { name: 'Insurance Charges',   charge_type: 'fixed',          amount: 75,   is_mandatory: true,  display_order: 9  },
    { name: 'Club House Charges',  charge_type: 'fixed',          amount: 100,  is_mandatory: false, display_order: 10 },
  ];

  for (const ch of chargeHeads) {
    await ChargeHead.findOrCreate({
      where:    { society_id: society.id, name: ch.name },
      defaults: { ...ch, society_id: society.id, is_active: true, created_by: societyAdmin.id },
    });
  }
  console.log(`  ✔ ${chargeHeads.length} Charge Heads created`);

  // ── Notices ────────────────────────────────────────────────────────────────
  const today = new Date().toISOString().split('T')[0];
  await Notice.findOrCreate({
    where: { society_id: society.id, title: 'Welcome to Sunshine Residency Portal' },
    defaults: {
      society_id:   society.id,
      title:        'Welcome to Sunshine Residency Portal',
      content:      'Dear Residents, Welcome to our new Society Management Portal. You can now view your bills, payments, and ledger online. Please login with your registered mobile number and assigned password.',
      notice_type:  'general',
      priority:     'high',
      is_published: true,
      publish_date: today,
      created_by:   societyAdmin.id,
    },
  });
  await Notice.findOrCreate({
    where: { society_id: society.id, title: 'Monthly Maintenance Due - March 2026' },
    defaults: {
      society_id:   society.id,
      title:        'Monthly Maintenance Due - March 2026',
      content:      'Maintenance dues for March 2026 are due by 15th March 2026. Avoid late fees of ₹200. Payment modes: Cash, Cheque, UPI.',
      notice_type:  'billing',
      priority:     'high',
      is_published: true,
      publish_date: today,
      created_by:   societyAdmin.id,
    },
  });
  console.log('  ✔ Sample notices created');

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n🎉 Demo data seeded successfully!');
  console.log('══════════════════════════════════════════');
  console.log('📋 Login Credentials:');
  console.log('   Super Admin   → mobile: 9999999999 | password: Admin@123');
  console.log('   Society Admin → mobile: 9876543210 | password: Admin@123');
  console.log('   Members       → mobile: 91x-96x    | password: Member@123');
  console.log('══════════════════════════════════════════\n');
};

// ── Main entry ────────────────────────────────────────────────────────────────
const initDatabase = async () => {
  await ensureDatabaseExists();  // Step 1 — create DB if needed
  await syncModels();            // Step 2 — create / alter tables
  await seedIfEmpty();           // Step 3 — seed only when empty
};

// Allow running standalone: node src/scripts/dbInit.js
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Database initialisation failed:', err.message);
      console.error(err);
      process.exit(1);
    });
}

module.exports = { initDatabase };
