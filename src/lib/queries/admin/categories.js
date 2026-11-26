import dbConnect from '@/lib/db';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { SUBCATEGORIES_BY_PARENT, PRODUCT_TYPES_LIST } from '@/constants/taxonomy';
import { syncSiteCategories } from '@/lib/mutations/admin/categories';

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

export async function getCategories({ page = 1, limit = 10, search = '' } = {}) {
  await dbConnect();

  const query = {};
  if (search) {
    const safeSearch = escapeRegex(search);
    query.name = { $regex: safeSearch, $options: 'i' };
  }

  const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

  const [data, total] = await Promise.all([
    Category.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Math.max(1, limit))
      .populate('parent', 'name')
      .lean(),
    Category.countDocuments(query),
  ]);

  return {
    data: data.map(d => ({
      ...d,
      _id: d._id.toString(),
      parent: d.parent ? { ...d.parent, _id: d.parent._id.toString() } : null,
      createdAt: d.createdAt ? d.createdAt.toISOString() : null,
      updatedAt: d.updatedAt ? d.updatedAt.toISOString() : null,
    })),
    total,
    page: Math.max(1, page),
    limit: Math.max(1, limit),
    totalPages: Math.ceil(total / Math.max(1, limit)),
  };
}

export async function getCategoryById(id) {
  await dbConnect();
  const data = await Category.findById(id).lean();
  if (!data) return null;
  return {
    ...data,
    _id: data._id.toString(),
    parent: data.parent ? data.parent.toString() : null
  };
}

// Helper to get all parent candidates (excluding self and children)
export async function getCategoryParentCandidates(excludeId = null) {
  await dbConnect();
  // Very simplistic circular prevention: exclude self.
  // Deep circular prevention requires recursive fetching which is heavy,
  // so we at least prevent selecting self.
  const query = excludeId ? { _id: { $ne: excludeId } } : {};
  const data = await Category.find(query).select('name _id').sort({ name: 1 }).lean();
  return data.map(d => ({ ...d, _id: d._id.toString() }));
}


// ── Site structure (what the storefront navbar shows) ─────────────────────
// Mirrors the BAGS / SHOES / ACCESSORIES / CLOTHING mega-menu "CATEGORIES"
// columns, which are built from SUBCATEGORIES_BY_PARENT in constants/taxonomy.

export async function getSiteCategoryStructure() {
  await dbConnect();

  try {
    await syncSiteCategories({ skipRevalidate: true });
  } catch (err) {
    console.error('[Admin Categories] Auto-sync error:', err);
  }

  const NAV_PARENTS = PRODUCT_TYPES_LIST.filter((p) => p.slug !== 'watches');
  const allSlugs = [];
  for (const p of NAV_PARENTS) {
    allSlugs.push(p.slug);
    for (const sub of SUBCATEGORIES_BY_PARENT[p.slug] || []) allSlugs.push(sub.slug);
  }

  const docs = await Category.find({ slug: { $in: allSlugs } })
    .select('name slug parent isActive')
    .populate('parent', 'name slug')
    .lean();
  const bySlug = new Map(docs.map((d) => [d.slug, d]));

  const ids = docs.map((d) => d._id);
  const counts = await Product.aggregate([
    { $match: { category: { $in: ids } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countById = new Map(counts.map((c) => [c._id.toString(), c.count]));

  function describe(slug, fallbackName, expectedParentSlug = null) {
    const doc = bySlug.get(slug);
    if (!doc) {
      return { name: fallbackName, slug, exists: false, href: `/collections/${slug}` };
    }
    return {
      _id: doc._id.toString(),
      name: doc.name,
      slug,
      exists: true,
      isActive: doc.isActive !== false,
      productCount: countById.get(doc._id.toString()) || 0,
      parentName: doc.parent?.name || null,
      parentMismatch: expectedParentSlug ? doc.parent?.slug !== expectedParentSlug : false,
      href: `/collections/${slug}`,
    };
  }

  return NAV_PARENTS.map((p) => ({
    ...describe(p.slug, p.name),
    navLabel: p.name.toUpperCase(),
    children: (SUBCATEGORIES_BY_PARENT[p.slug] || []).map((sub) =>
      describe(sub.slug, sub.name, p.slug)
    ),
  }));
}
