require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { sequelize, Society, User, Wing, Flat, Member, ChargeHead, Notice } = require('../models');

const seed = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log('🌱 Starting seeder...');

    // ── Super Admin ──────────────────────────────────────────────────────────
    const superAdminPassword = await bcrypt.hash('Admin@123', 12);
    const [superAdmin] = await User.findOrCreate({
      where: { mobile: '9999999999' },
      defaults: {
        name: 'Super Admin',
        email: 'superadmin@sms.com',
        mobile: '9999999999',
        password_hash: superAdminPassword,
        role: 'super_admin',
        is_first_login: false,
        society_id: null,
      },
    });
    console.log(`✅ Super Admin: mobile=9999999999, password=Admin@123`);

    // ── Society 1 ────────────────────────────────────────────────────────────
    const [society1] = await Society.findOrCreate({
      where: { name: 'Sunshine Residency' },
      defaults: {
        name: 'Sunshine Residency',
        registration_number: 'MH/2018/REG/00123',
        address: '12, Palm Boulevard, Andheri West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400053',
        contact_mobile: '9876543210',
        contact_email: 'admin@sunshineresidency.com',
        gst_number: '27AABCU9603R1ZX',
        billing_cycle_day: 1,
        due_days: 15,
        late_fee_enabled: true,
        late_fee_type: 'fixed',
        late_fee_amount: 200,
        status: 'active',
        created_by: superAdmin.id,
      },
    });
    console.log(`✅ Society created: ${society1.name}`);

    // Society Admin for Society 1
    const adminPassword = await bcrypt.hash('Admin@123', 12);
    const [societyAdmin] = await User.findOrCreate({
      where: { mobile: '9876543210' },
      defaults: {
        society_id: society1.id,
        name: 'Ramesh Kumar',
        email: 'ramesh@sunshineresidency.com',
        mobile: '9876543210',
        password_hash: adminPassword,
        role: 'society_admin',
        is_first_login: false,
        created_by: superAdmin.id,
      },
    });
    console.log(`✅ Society Admin: mobile=9876543210, password=Admin@123`);

    // ── Wings ────────────────────────────────────────────────────────────────
    const [wingA] = await Wing.findOrCreate({
      where: { society_id: society1.id, name: 'Wing A' },
      defaults: { society_id: society1.id, name: 'Wing A', description: 'Tower A - East Block', created_by: societyAdmin.id },
    });
    const [wingB] = await Wing.findOrCreate({
      where: { society_id: society1.id, name: 'Wing B' },
      defaults: { society_id: society1.id, name: 'Wing B', description: 'Tower B - West Block', created_by: societyAdmin.id },
    });
    console.log('✅ Wings created: Wing A, Wing B');

    // ── Flats ────────────────────────────────────────────────────────────────
    const flatsData = [
      { flat_number: 'A-101', floor: 1, flat_type: '2BHK', area_sqft: 950, wing_id: wingA.id, ownership_status: 'owner', num_four_wheelers: 1 },
      { flat_number: 'A-102', floor: 1, flat_type: '3BHK', area_sqft: 1200, wing_id: wingA.id, ownership_status: 'owner', num_two_wheelers: 1, num_four_wheelers: 1 },
      { flat_number: 'A-201', floor: 2, flat_type: '2BHK', area_sqft: 950, wing_id: wingA.id, ownership_status: 'tenant' },
      { flat_number: 'A-202', floor: 2, flat_type: '1BHK', area_sqft: 650, wing_id: wingA.id, ownership_status: 'owner' },
      { flat_number: 'B-101', floor: 1, flat_type: '3BHK', area_sqft: 1350, wing_id: wingB.id, ownership_status: 'owner', num_four_wheelers: 2 },
      { flat_number: 'B-102', floor: 1, flat_type: '2BHK', area_sqft: 980, wing_id: wingB.id, ownership_status: 'tenant', num_two_wheelers: 1 },
    ];

    const createdFlats = [];
    for (const fd of flatsData) {
      const [flat] = await Flat.findOrCreate({
        where: { society_id: society1.id, flat_number: fd.flat_number, wing_id: fd.wing_id },
        defaults: { ...fd, society_id: society1.id, opening_balance: 0, created_by: societyAdmin.id },
      });
      createdFlats.push(flat);
    }
    console.log(`✅ ${createdFlats.length} Flats created`);

    // ── Members ──────────────────────────────────────────────────────────────
    const membersData = [
      { flat: createdFlats[0], name: 'Suresh Mehta', mobile: '9111111111', email: 'suresh@gmail.com', relation: 'owner' },
      { flat: createdFlats[1], name: 'Priya Sharma', mobile: '9222222222', email: 'priya@gmail.com', relation: 'owner' },
      { flat: createdFlats[2], name: 'Arun Patel', mobile: '9333333333', email: 'arun@gmail.com', relation: 'tenant' },
      { flat: createdFlats[3], name: 'Deepa Iyer', mobile: '9444444444', email: 'deepa@gmail.com', relation: 'owner' },
      { flat: createdFlats[4], name: 'Vijay Nair', mobile: '9555555555', email: 'vijay@gmail.com', relation: 'owner' },
      { flat: createdFlats[5], name: 'Anita Singh', mobile: '9666666666', email: 'anita@gmail.com', relation: 'tenant' },
    ];

    const memberPassword = await bcrypt.hash('Member@123', 12);
    for (const md of membersData) {
      const [userAccount] = await User.findOrCreate({
        where: { mobile: md.mobile },
        defaults: {
          society_id: society1.id, name: md.name, email: md.email, mobile: md.mobile,
          password_hash: memberPassword, role: 'member', is_first_login: true,
          created_by: societyAdmin.id,
        },
      });
      await Member.findOrCreate({
        where: { society_id: society1.id, flat_id: md.flat.id, mobile: md.mobile },
        defaults: {
          society_id: society1.id, flat_id: md.flat.id, user_id: userAccount.id,
          name: md.name, mobile: md.mobile, email: md.email, relation: md.relation,
          is_primary: true, is_active: true, created_by: societyAdmin.id,
        },
      });
    }
    console.log(`✅ ${membersData.length} Members created (password=Member@123)`);

    // ── Charge Heads ─────────────────────────────────────────────────────────
    const chargeHeadsData = [
      { name: 'Maintenance Charges', charge_type: 'area_based', amount: 2.5, is_mandatory: true, display_order: 1 },
      { name: 'Sinking Fund', charge_type: 'area_based', amount: 0.5, is_mandatory: true, display_order: 2 },
      { name: 'Water Charges', charge_type: 'fixed', amount: 300, is_mandatory: true, display_order: 3 },
      { name: 'Common Electricity', charge_type: 'fixed', amount: 150, is_mandatory: true, display_order: 4 },
      { name: 'Security Charges', charge_type: 'fixed', amount: 200, is_mandatory: true, display_order: 5 },
      { name: 'Lift Maintenance', charge_type: 'fixed', amount: 100, is_mandatory: true, display_order: 6 },
      { name: 'Parking Charges', charge_type: 'quantity_based', amount: 250, is_mandatory: false, display_order: 7 },
      { name: 'Repair Fund', charge_type: 'area_based', amount: 0.25, is_mandatory: true, display_order: 8 },
      { name: 'Insurance Charges', charge_type: 'fixed', amount: 75, is_mandatory: true, display_order: 9 },
      { name: 'Club House Charges', charge_type: 'fixed', amount: 100, is_mandatory: false, display_order: 10 },
    ];

    for (const ch of chargeHeadsData) {
      await ChargeHead.findOrCreate({
        where: { society_id: society1.id, name: ch.name },
        defaults: { ...ch, society_id: society1.id, is_active: true, created_by: societyAdmin.id },
      });
    }
    console.log(`✅ ${chargeHeadsData.length} Charge Heads created`);

    // ── Notices ──────────────────────────────────────────────────────────────
    await Notice.findOrCreate({
      where: { society_id: society1.id, title: 'Welcome to Sunshine Residency Portal' },
      defaults: {
        society_id: society1.id,
        title: 'Welcome to Sunshine Residency Portal',
        content: 'Dear Residents, Welcome to our new Society Management Portal. You can now view your bills, payments, and ledger online. Please login with your registered mobile number and assigned password. For any issues, contact the society office.',
        notice_type: 'general', priority: 'high', is_published: true,
        publish_date: new Date().toISOString().split('T')[0],
        created_by: societyAdmin.id,
      },
    });
    await Notice.findOrCreate({
      where: { society_id: society1.id, title: 'Monthly Maintenance Due - March 2026' },
      defaults: {
        society_id: society1.id,
        title: 'Monthly Maintenance Due - March 2026',
        content: 'This is a reminder that maintenance dues for March 2026 are due by 15th March 2026. Please make the payment on time to avoid late fees of ₹200. Payment modes: Cash, Cheque, UPI.',
        notice_type: 'billing', priority: 'high', is_published: true,
        publish_date: new Date().toISOString().split('T')[0],
        created_by: societyAdmin.id,
      },
    });
    console.log('✅ Sample notices created');

    console.log('\n🎉 Seeding completed successfully!');
    console.log('──────────────────────────────────');
    console.log('📋 Demo Credentials:');
    console.log('  Super Admin  — Mobile: 9999999999 | Password: Admin@123');
    console.log('  Society Admin — Mobile: 9876543210 | Password: Admin@123');
    console.log('  Members       — Mobile: 9111111111 to 9666666666 | Password: Member@123');
    console.log('──────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

seed();
