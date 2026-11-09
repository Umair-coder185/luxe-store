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

import { LUXURY_TAXONOMY } from '@/constants/taxonomy';

export async function getProductFormData() {
  await dbConnect();

  // Find categories actively used by existing products
  const usedCategoryIds = await Product.distinct('category', { isActive: true });
  const canonicalSlugs = Object.keys(LUXURY_TAXONOMY);

  // Safely deactivate unused junk seed categories (not in luxury taxonomy, 0 products)
  try {
    await Category.updateMany(
      {
        isActive: true,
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
      ],
    })
      .select('name slug')
      .sort({ name: 1 })
      .lean(),
    Collection.find({ isActive: true }).select('name').sort({ name: 1 }).lean(),
  ]);

  // Deduplicate categories by lowercase name
  const seenCategoryNames = new Set();
  const cleanCategories = [];
  for (const cat of rawCategories) {
    const key = cat.name.trim().toLowerCase();
    if (seenCategoryNames.has(key)) continue;
    seenCategoryNames.add(key);
    cleanCategories.push({
      _id: cat._id.toString(),
      name: cat.name.trim(),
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
