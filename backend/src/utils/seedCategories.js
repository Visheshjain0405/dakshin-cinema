const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const connectDB = require('../config/db');
const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  { name: 'Tollywood', slug: 'tollywood', description: 'Telugu cinema news, updates, and reviews' },
  { name: 'Kollywood', slug: 'kollywood', description: 'Tamil cinema news, updates, and reviews' },
  { name: 'Sandalwood', slug: 'sandalwood', description: 'Kannada cinema news, updates, and reviews' },
  { name: 'Mollywood', slug: 'mollywood', description: 'Malayalam cinema news, updates, and reviews' }
];

async function seedCategories() {
  await connectDB();

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
  }

  console.log('[SeedCategories] Default South Indian cinema categories verified.');
  await mongoose.disconnect();
  process.exit(0);
}

seedCategories().catch((err) => {
  console.error('[SeedCategories] Error:', err.message);
  process.exit(1);
});
