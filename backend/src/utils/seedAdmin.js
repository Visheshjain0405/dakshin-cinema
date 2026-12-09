const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const connectDB = require('../config/db');
const Admin = require('../models/Admin');

async function seedAdmin() {
  const name = process.env.ADMIN_NAME || 'Dakshin Admin';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('[SeedAdmin] Please set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    process.exit(1);
  }

  await connectDB();

  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log(`[SeedAdmin] Admin already exists: ${email}`);
  } else {
    await Admin.create({
      name,
      email,
      password,
      role: 'super_admin'
    });
    console.log(`[SeedAdmin] Created super_admin account: ${email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error('[SeedAdmin] Error:', err.message);
  process.exit(1);
});
