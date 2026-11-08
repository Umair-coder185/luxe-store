/**
 * Safe, idempotent migration script to restructure LUXE Store navigation
 * to match the Trading In Style editorial aesthetic.
 *
 * Rules:
 * - ZERO product deletions.
 * - Safely re-parents existing categories without breaking product references.
 * - Removes legacy WOMEN / MEN / EDITS / CONSIGN navigation entries.
 * - Seeds clean Trading In Style NavigationMenu documents.
 *
 * Usage:
 *   node -r dotenv/config scripts/updateNavigationAndCategories.js dotenv_config_path=.env.local
 */

require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    description: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const NavigationMenuSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    href: { type: String, default: null },
    type: { type: String, enum: ['LINK', 'MEGA_MENU'], required: true },
    order: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
    sections: [
      {
        label: { type: String, required: true },
        sourceType: { type: String, enum: ['CATEGORY_BRANDS', 'STATIC_LINKS'], required: true },
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
        links: [
          {
            label: { type: String },
            href: { type: String },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

const Category = mongoose.models.Category || mongoose.model('Category', CategorySchema);
const NavigationMenu = mongoose.models.NavigationMenu || mongoose.model('NavigationMenu', NavigationMenuSchema);

async function findOrCreateCategory(name, slug, parentId = null) {
  let doc = await Category.findOne({ slug });
  if (!doc) {
    doc = await Category.create({
      name,
      slug,
      parent: parentId,
      isActive: true,
      description: `Curated ${name} collection`,
    });
    console.log(`[+] Created category: ${name} (${slug})`);
  } else if (parentId && (!doc.parent || doc.parent.toString() !== parentId.toString())) {
    doc.parent = parentId;
    await doc.save();
    console.log(`[~] Updated parent for category: ${name} (${slug})`);
  }
  return doc;
}

async function migrate() {
  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not set in .env.local');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Successfully connected to MongoDB.');

  // 1. Ensure primary top-level categories exist
  console.log('\n--- 1. Checking Top-Level Categories ---');
  const bagsParent = await findOrCreateCategory('Bags', 'bags');
  const shoesParent = await findOrCreateCategory('Shoes', 'shoes');
  const accessoriesParent = await findOrCreateCategory('Accessories', 'accessories');
  const clothingParent = await findOrCreateCategory('Clothing', 'clothing');
  const watchesParent = await findOrCreateCategory('Watches', 'watches');

  // 2. Subcategories for BAGS
  console.log('\n--- 2. Setting Up Bags Subcategories ---');
  await findOrCreateCategory('Clutches', 'clutches', bagsParent._id);
  await findOrCreateCategory('Cross-Body Bags', 'cross-body-bags', bagsParent._id);
  await findOrCreateCategory('Evening Bags', 'evening-bags', bagsParent._id);
  await findOrCreateCategory('Mini Bags', 'mini-bags', bagsParent._id);
  await findOrCreateCategory('Shoulder Bags', 'shoulder-bags', bagsParent._id);
  await findOrCreateCategory('Tote Bags', 'tote-bags', bagsParent._id);

  // Re-parent any existing legacy handbag categories safely
  const legacyBagSlugs = ['bowler-style-mini-bags', 'belted-crossbody-bags', 'slouchy-hobo-totes', 'mens-crossbody-bags', 'mens-sling-bags', 'mens-messenger-bags'];
  for (const slug of legacyBagSlugs) {
    const existing = await Category.findOne({ slug });
    if (existing && !existing.parent) {
      existing.parent = bagsParent._id;
      await existing.save();
      console.log(`[~] Re-parented legacy bag category: ${slug}`);
    }
  }

  // 3. Subcategories for SHOES
  console.log('\n--- 3. Setting Up Shoes Subcategories ---');
  await findOrCreateCategory('Boots', 'boots', shoesParent._id);
  await findOrCreateCategory('Heels', 'heels', shoesParent._id);
  await findOrCreateCategory('Flats', 'flats', shoesParent._id);
  await findOrCreateCategory('Sandals', 'sandals', shoesParent._id);
  await findOrCreateCategory('Sneakers', 'sneakers', shoesParent._id);

  // 4. Subcategories for ACCESSORIES
  console.log('\n--- 4. Setting Up Accessories Subcategories ---');
  await findOrCreateCategory('Belts', 'belts', accessoriesParent._id);
  await findOrCreateCategory('Jewellery', 'jewellery', accessoriesParent._id);
  await findOrCreateCategory('Scarves', 'scarves', accessoriesParent._id);
  await findOrCreateCategory('Sunglasses', 'sunglasses', accessoriesParent._id);
  await findOrCreateCategory('Wallets', 'wallets', accessoriesParent._id);

  // 5. Subcategories for CLOTHING
  console.log('\n--- 5. Setting Up Clothing Subcategories ---');
  await findOrCreateCategory('Dresses', 'dresses', clothingParent._id);
  await findOrCreateCategory('Jackets & Coats', 'jackets-coats', clothingParent._id);
  await findOrCreateCategory('Knitwear', 'knitwear', clothingParent._id);
  await findOrCreateCategory('Tops', 'tops', clothingParent._id);
  await findOrCreateCategory('Trousers & Skirts', 'trousers-skirts', clothingParent._id);

  // 6. Restructure NavigationMenu collection
  console.log('\n--- 6. Updating NavigationMenu Documents ---');
  // Remove legacy forbidden menus
  const deleteResult = await NavigationMenu.deleteMany({
    label: { $in: [/^women$/i, /^men$/i, /^edits$/i, /^consign$/i] },
  });
  console.log(`Removed ${deleteResult.deletedCount} legacy navigation documents (WOMEN, MEN, etc.)`);

  // Clear existing menu documents so clean Trading In Style ordering is guaranteed
  await NavigationMenu.deleteMany({});

  const menusToSeed = [
    {
      label: 'JUST IN',
      href: '/new-arrivals',
      type: 'MEGA_MENU',
      order: 10,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: null,
          links: [
            { label: 'Shop All', href: '/new-arrivals' },
            { label: 'New This Week', href: '/new-arrivals?period=week' },
            { label: 'New This Month', href: '/new-arrivals?period=month' },
          ],
        },
      ],
    },
    {
      label: 'DESIGNERS',
      href: '/designers',
      type: 'MEGA_MENU',
      order: 20,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: null,
          links: [
            { label: 'Designers A-Z', href: '/designers' },
            { label: 'Shop All', href: '/brands' },
          ],
        },
        {
          label: 'TRENDING',
          sourceType: 'CATEGORY_BRANDS',
          category: null,
          links: [
            { label: 'Balenciaga', href: '/brands/balenciaga' },
            { label: 'Bottega Veneta', href: '/brands/bottega-veneta' },
            { label: 'Chanel', href: '/brands/chanel' },
            { label: 'Louis Vuitton', href: '/brands/louis-vuitton' },
            { label: 'Miu Miu', href: '/brands/miu-miu' },
            { label: 'Prada', href: '/brands/prada' },
            { label: 'Saint Laurent', href: '/brands/saint-laurent' },
            { label: 'Gucci', href: '/brands/gucci' },
          ],
        },
      ],
    },
    {
      label: 'BAGS',
      href: '/collections/bags',
      type: 'MEGA_MENU',
      order: 30,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: bagsParent._id,
          links: [
            { label: 'Shop All', href: '/collections/bags' },
            { label: 'Just In', href: '/new-arrivals?category=bags' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          category: bagsParent._id,
          links: [
            { label: 'Shop All', href: '/collections/bags' },
            { label: 'Clutches', href: '/collections/clutches' },
            { label: 'Cross-Body', href: '/collections/cross-body' },
            { label: 'Evening Bags', href: '/collections/evening-bags' },
            { label: 'Mini Bags', href: '/collections/mini-bags' },
            { label: 'Shoulder Bags', href: '/collections/shoulder-bags' },
            { label: 'Tote Bags', href: '/collections/tote-bags' },
          ],
        },
        {
          label: 'DESIGNER',
          sourceType: 'CATEGORY_BRANDS',
          category: bagsParent._id,
          links: [],
        },
      ],
    },
    {
      label: 'SHOES',
      href: '/collections/shoes',
      type: 'MEGA_MENU',
      order: 40,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: shoesParent._id,
          links: [
            { label: 'Shop All', href: '/collections/shoes' },
            { label: 'Just In', href: '/new-arrivals?category=shoes' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          category: shoesParent._id,
          links: [
            { label: 'Shop All', href: '/collections/shoes' },
            { label: 'Boots', href: '/collections/boots' },
            { label: 'Heels', href: '/collections/heels' },
            { label: 'Flats', href: '/collections/flats' },
            { label: 'Sandals', href: '/collections/sandals' },
            { label: 'Sneakers', href: '/collections/sneakers' },
          ],
        },
        {
          label: 'DESIGNER',
          sourceType: 'CATEGORY_BRANDS',
          category: shoesParent._id,
          links: [],
        },
      ],
    },
    {
      label: 'ACCESSORIES',
      href: '/collections/accessories',
      type: 'MEGA_MENU',
      order: 50,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: accessoriesParent._id,
          links: [
            { label: 'Shop All', href: '/collections/accessories' },
            { label: 'Just In', href: '/new-arrivals?category=accessories' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          category: accessoriesParent._id,
          links: [
            { label: 'Shop All', href: '/collections/accessories' },
            { label: 'Belts', href: '/collections/belts' },
            { label: 'Jewellery', href: '/collections/jewellery' },
            { label: 'Scarves', href: '/collections/scarves' },
            { label: 'Sunglasses', href: '/collections/sunglasses' },
            { label: 'Wallets', href: '/collections/wallets' },
          ],
        },
        {
          label: 'DESIGNER',
          sourceType: 'CATEGORY_BRANDS',
          category: accessoriesParent._id,
          links: [],
        },
      ],
    },
    {
      label: 'CLOTHING',
      href: '/collections/clothing',
      type: 'MEGA_MENU',
      order: 60,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: clothingParent._id,
          links: [
            { label: 'Shop All', href: '/collections/clothing' },
            { label: 'Just In', href: '/new-arrivals?category=clothing' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          category: clothingParent._id,
          links: [
            { label: 'Shop All', href: '/collections/clothing' },
            { label: 'Dresses', href: '/collections/dresses' },
            { label: 'Jackets & Coats', href: '/collections/jackets-coats' },
            { label: 'Knitwear', href: '/collections/knitwear' },
            { label: 'Tops', href: '/collections/tops' },
            { label: 'Trousers & Skirts', href: '/collections/trousers-skirts' },
          ],
        },
        {
          label: 'DESIGNER',
          sourceType: 'CATEGORY_BRANDS',
          category: clothingParent._id,
          links: [],
        },
      ],
    },
    {
      label: 'WATCHES',
      href: '/watches',
      type: 'MEGA_MENU',
      order: 70,
      isVisible: true,
      sections: [
        {
          label: 'SHOP BY',
          sourceType: 'STATIC_LINKS',
          category: watchesParent._id,
          links: [
            { label: 'Shop All', href: '/watches' },
            { label: 'Just In', href: '/new-arrivals?category=watches' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          category: watchesParent._id,
          links: [
            { label: 'Chronographs', href: '/watches?type=chronograph' },
            { label: 'Dress Watches', href: '/watches?type=dress' },
            { label: 'Sports & Dive', href: '/watches?type=sports' },
          ],
        },
        {
          label: 'MAISON',
          sourceType: 'STATIC_LINKS',
          category: watchesParent._id,
          links: [
            { label: 'Rolex', href: '/brands/rolex' },
            { label: 'Patek Philippe', href: '/brands/patek-philippe' },
            { label: 'Audemars Piguet', href: '/brands/audemars-piguet' },
            { label: 'Cartier', href: '/brands/cartier' },
            { label: 'Omega', href: '/brands/omega' },
          ],
        },
      ],
    },
    {
      label: 'BLOG',
      href: '/blog',
      type: 'LINK',
      order: 80,
      isVisible: true,
      sections: [],
    },
  ];

  for (const m of menusToSeed) {
    await NavigationMenu.create(m);
    console.log(`[+] Seeded NavigationMenu: ${m.label}`);
  }

  console.log('\nMigration successfully finished. Zero products were modified or deleted.');
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

