import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import Brand from '@/models/Brand';
import Category from '@/models/Category';
import Collection from '@/models/Collection';
import mongoose from 'mongoose';

export async function getProducts(options = {}) {
  await dbConnect();

  const { page = 1, limit = 20, search, category, brand, isActive } = options;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const query = {};

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { slug: { $regex: escaped, $options: 'i' } }
    ];
  }

  if (category && mongoose.Types.ObjectId.isValid(category)) query.category = category;
  if (brand && mongoose.Types.ObjectId.isValid(brand)) query.brand = brand;
  if (isActive !== undefined && isActive !== '') {
    query.isActive = isActive === 'true' || isActive === true;
  }

  const [total, data] = await Promise.all([
    Product.countDocuments(query),
    Product.find(query)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean()
  ]);

  return {
    data: data.map(d => ({
      ...d,
      _id: d._id.toString(),
      category: d.category ? { ...d.category, _id: d.category._id.toString() } : null,
      brand: d.brand ? { ...d.brand, _id: d.brand._id.toString() } : null,
      collections: (d.collections || []).map(c => c.toString()),
      images: (d.images || []).map(img => ({
        ...img,
        _id: img._id ? img._id.toString() : undefined
      })),
      variants: (d.variants || []).map(v => ({
        ...v,
        _id: v._id ? v._id.toString() : undefined
      })),
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    })),
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  };
}

export async function getProduct(id) {
  await dbConnect();
  const product = await Product.findById(id).lean();
  if (!product) return null;

  return {
    ...product,
    _id: product._id.toString(),
    category: product.category.toString(),
    brand: product.brand.toString(),
    collections: (product.collections || []).map(c => c.toString()),
    images: (product.images || []).map(img => ({
      ...img,
      _id: img._id ? img._id.toString() : undefined
    })),
    variants: (product.variants || []).map(v => ({
      ...v,
      _id: v._id ? v._id.toString() : undefined
    })),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

import { LUXURY_TAXONOMY, SUBCATEGORIES_BY_PARENT } from '@/constants/taxonomy';
import { syncSiteCategories } from '@/lib/mutations/admin/categories';

const TOP_LEVEL_SLUGS = ['bags', 'shoes', 'accessories', 'clothing', 'watches'];

function findParentSlugForCategory(catSlug) {
  if (!catSlug || TOP_LEVEL_SLUGS.includes(catSlug)) return null;
  if (LUXURY_TAXONOMY[catSlug]?.parentSlug) {
    return LUXURY_TAXONOMY[catSlug].parentSlug;
  }
  for (const [key, def] of Object.entries(LUXURY_TAXONOMY)) {
    if (def.matchSlugs && def.matchSlugs.includes(catSlug)) {
      return def.parentSlug || key;
    }
  }
  if (/(bag|tote|clutch|crossbody|satchel|purse|hobo)/i.test(catSlug)) return 'bags';
  if (/(shoe|boot|heel|flat|sandal|sneaker|loafer)/i.test(catSlug)) return 'shoes';
  if (/(belt|scarf|jewel|sunglass|wallet|charm|ring|necklace)/i.test(catSlug)) return 'accessories';
  if (/(dress|shirt|top|coat|jacket|knit|pant|skirt|jean|denim)/i.test(catSlug)) return 'clothing';
  if (/(watch|timepiece|chronograph)/i.test(catSlug)) return 'watches';
  return null;
}

export async function getProductFormData() {
  await dbConnect();

  // Ensure all Navbar Navigation items & Navbar Categories exist in DB with valid parent links
  try {
    await syncSiteCategories({ skipRevalidate: true });
  } catch (syncErr) {
    console.error('[Admin] Category sync error:', syncErr);
  }

  // Find categories actively used by existing products
  const usedCategoryIds = await Product.distinct('category', { isActive: true });
  const subCategorySlugs = Object.values(SUBCATEGORIES_BY_PARENT).flat().map((s) => s.slug);
  const canonicalSlugs = Array.from(
    new Set([...Object.keys(LUXURY_TAXONOMY), ...TOP_LEVEL_SLUGS, ...subCategorySlugs])
  );

  // Safely deactivate legacy top-level categories (like Women / Men) not in luxury taxonomy and with 0 products
  try {
    await Category.updateMany(
      {
        isActive: true,
        parent: null,
        slug: { $nin: canonicalSlugs },
        _id: { $nin: usedCategoryIds },
      },
      { $set: { isActive: false } }
    );
  } catch (cleanErr) {
    console.error('[Admin] Category deactivation error:', cleanErr);
  }

  const [brands, rawCategories, collections] = await Promise.all([
    Brand.find({ isActive: true }).select('name slug').sort({ name: 1 }).lean(),
    Category.find({
      isActive: true,
      $or: [
        { _id: { $in: usedCategoryIds } },
        { slug: { $in: canonicalSlugs } },
        { parent: { $ne: null } },
      ],
    })
      .select('name slug parent')
      .sort({ name: 1 })
      .lean(),
    Collection.find({ isActive: true }).select('name').sort({ name: 1 }).lean(),
  ]);

  // Index categories by ID and Slug for fast parent resolution
  const catById = new Map();
  const catBySlug = new Map();
  for (const cat of rawCategories) {
    catById.set(cat._id.toString(), cat);
    catBySlug.set(cat.slug, cat);
  }

  // Deduplicate categories by (parentId + lowercase name), keeping top-level and hierarchy info
  const seenCategoryKeys = new Set();
  const cleanCategories = [];

  for (const cat of rawCategories) {
    const isTopLevel = TOP_LEVEL_SLUGS.includes(cat.slug);
    let parentId = null;
    let parentSlug = null;

    if (!isTopLevel) {
      if (cat.parent && catById.has(cat.parent.toString())) {
        const parentDoc = catById.get(cat.parent.toString());
        parentId = parentDoc._id.toString();
        parentSlug = parentDoc.slug;
      } else {
        const resolvedParentSlug = findParentSlugForCategory(cat.slug);
        if (resolvedParentSlug && catBySlug.has(resolvedParentSlug)) {
          const parentDoc = catBySlug.get(resolvedParentSlug);
          parentId = parentDoc._id.toString();
          parentSlug = parentDoc.slug;
        }
      }
    }

    const dedupeKey = `${parentId || 'root'}::${cat.name.trim().toLowerCase()}`;
    if (seenCategoryKeys.has(dedupeKey)) continue;
    seenCategoryKeys.add(dedupeKey);

    cleanCategories.push({
      _id: cat._id.toString(),
      name: cat.name.trim(),
      slug: cat.slug,
      parentId,
      parentSlug,
      isTopLevel: Boolean(isTopLevel),
    });
  }

  // Deduplicate brands by lowercase name
  const seenBrandNames = new Set();
  const cleanBrands = [];
  for (const b of brands) {
    const key = b.name.trim().toLowerCase();
    if (seenBrandNames.has(key)) continue;
    seenBrandNames.add(key);
    cleanBrands.push({
      _id: b._id.toString(),
      name: b.name.trim(),
    });
  }

  return {
    brands: cleanBrands,
    categories: cleanCategories,
    collections: collections.map((c) => ({ _id: c._id.toString(), name: c.name })),
  };
}
