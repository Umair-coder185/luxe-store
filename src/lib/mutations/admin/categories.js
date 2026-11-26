import dbConnect from '@/lib/db';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/lib/cache/tags';

export async function createCategory(data) {
  await dbConnect();

  const existing = await Category.findOne({ slug: data.slug }).lean();
  if (existing) {
    throw new Error('A category with this slug already exists');
  }

  // Ensure parent is null if empty string
  const payload = { ...data, parent: data.parent || null };

  const category = await Category.create(payload);
  try {
    revalidateTag(CACHE_TAGS.CATEGORIES);
  } catch (err) {
    console.error('[Admin Categories] revalidateTag error:', err);
  }
  return { ...category.toObject(), _id: category._id.toString() };
}

export async function updateCategory(id, data) {
  await dbConnect();

  if (data.slug) {
    const existing = await Category.findOne({ slug: data.slug, _id: { $ne: id } }).lean();
    if (existing) {
      throw new Error('A category with this slug already exists');
    }
  }

  const payload = { ...data, parent: data.parent || null };

  if (payload.parent) {
    if (payload.parent === id) {
      throw new Error('A category cannot be its own parent');
    }

    const proposedParent = await Category.findById(payload.parent).lean();
    if (proposedParent && proposedParent.parent && proposedParent.parent.toString() === id) {
      throw new Error('A direct circular relationship is not allowed');
    }
  }

  const category = await Category.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
  if (!category) throw new Error('Category not found');

  revalidateTag(CACHE_TAGS.CATEGORIES);
  return { ...category.toObject(), _id: category._id.toString() };
}

export async function deleteCategory(id) {
  await dbConnect();

  const category = await Category.findById(id).lean();
  if (!category) throw new Error('Category not found');

  // Delete protection 1: Check if products depend on this category
  const productCount = await Product.countDocuments({ category: id });
  if (productCount > 0) {
    throw new Error(`Cannot delete category. ${productCount} product(s) are currently assigned to it.`);
  }

  // Delete protection 2: Check if child categories depend on this category
  const childCount = await Category.countDocuments({ parent: id });
  if (childCount > 0) {
    throw new Error(`Cannot delete category. ${childCount} child categor(ies) depend on it.`);
  }

  // Delete protection 3: Check if Navigation references it
  const NavigationMenu = (await import('@/models/NavigationMenu')).default;
  const navCount = await NavigationMenu.countDocuments({ "sections.category": id });
  if (navCount > 0) {
    throw new Error(`Cannot delete category. It is referenced by a Storefront Navigation Menu.`);
  }

  await Category.findByIdAndDelete(id);
  revalidateTag(CACHE_TAGS.CATEGORIES);
  return { success: true };
}


// ── Sync storefront navbar categories into the database ───────────────────
// Non-destructive: creates missing categories, fixes parent links and
// re-activates navbar categories. Never deletes anything.
export async function syncSiteCategories({ skipRevalidate = false } = {}) {
  await dbConnect();

  const { SUBCATEGORIES_BY_PARENT, PRODUCT_TYPES_LIST } = await import('@/constants/taxonomy');
  const parents = PRODUCT_TYPES_LIST;

  const result = { created: [], reparented: [], activated: [] };

  for (const p of parents) {
    let parentDoc = await Category.findOne({ slug: p.slug });
    if (!parentDoc) {
      parentDoc = await Category.create({ name: p.name, slug: p.slug, parent: null, isActive: true });
      result.created.push(p.name);
    } else {
      const update = {};
      if (parentDoc.isActive === false) { update.isActive = true; result.activated.push(parentDoc.name); }
      if (parentDoc.parent) { update.parent = null; result.reparented.push(parentDoc.name); }
      if (Object.keys(update).length) await Category.updateOne({ _id: parentDoc._id }, { $set: update });
    }

    for (const sub of SUBCATEGORIES_BY_PARENT[p.slug] || []) {
      const doc = await Category.findOne({ slug: sub.slug });
      if (!doc) {
        await Category.create({ name: sub.name, slug: sub.slug, parent: parentDoc._id, isActive: true });
        result.created.push(sub.name);
        continue;
      }
      const update = {};
      if (!doc.parent || doc.parent.toString() !== parentDoc._id.toString()) {
        update.parent = parentDoc._id;
        result.reparented.push(doc.name);
      }
      if (doc.isActive === false) {
        update.isActive = true;
        result.activated.push(doc.name);
      }
      if (Object.keys(update).length) await Category.updateOne({ _id: doc._id }, { $set: update });
    }
  }

  if (!skipRevalidate) {
    try {
      revalidateTag(CACHE_TAGS.CATEGORIES);
    } catch (err) {
      console.error('[Admin Categories] revalidateTag error:', err);
    }
  }

  return result;
}
