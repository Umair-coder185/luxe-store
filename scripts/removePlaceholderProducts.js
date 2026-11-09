/**
 * Script to safely remove all placeholder/seed products with dummy photos
 * (picsum.photos / seed images / auto-generated signature handbags).
 *
 * Preserves all real curated luxury products.
 *
 * Usage:
 *   node -r dotenv/config scripts/removePlaceholderProducts.js dotenv_config_path=.env.local
 */

require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    name: String,
    slug: String,
    images: [{ url: String, publicId: String }],
    brand: mongoose.Schema.Types.ObjectId,
    category: mongoose.Schema.Types.ObjectId,
  },
  { timestamps: true }
);

const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

async function cleanPlaceholderProducts() {
  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not set in .env.local');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const placeholderFilter = {
    $or: [
      { 'images.url': { $regex: /picsum\.photos/i } },
      { 'images.publicId': { $regex: /^seed\//i } },
      { name: { $regex: /Signature Handbag$/i } },
    ],
  };

  const count = await Product.countDocuments(placeholderFilter);
  console.log(`Found ${count} placeholder products to remove.`);

  if (count === 0) {
    console.log('No placeholder products found. Database is already clean.');
    process.exit(0);
  }

  // Preview the first 5 products to be removed
  const sample = await Product.find(placeholderFilter)
    .limit(5)
    .select('name images.0.url')
    .lean();

  console.log('\nSample products being removed:');
  sample.forEach((p) => {
    console.log(` - ${p.name} (${p.images?.[0]?.url || 'no image'})`);
  });

  const deleteResult = await Product.deleteMany(placeholderFilter);
  console.log(`\nSuccessfully deleted ${deleteResult.deletedCount} placeholder products.`);

  const remaining = await Product.countDocuments({ isActive: true });
  console.log(`Remaining active products in database: ${remaining}`);

  await mongoose.disconnect();
  console.log('Disconnected from MongoDB.');
  process.exit(0);
}

cleanPlaceholderProducts().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});

