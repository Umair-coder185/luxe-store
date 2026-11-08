import Category from "@/models/Category";
import {
  LUXURY_TAXONOMY,
  PRODUCT_TYPES_LIST,
  SUBCATEGORIES_BY_PARENT,
  getTaxonomyEntry,
} from "@/constants/taxonomy";

// Re-export taxonomy constants for server queries
export {
  LUXURY_TAXONOMY,
  PRODUCT_TYPES_LIST,
  SUBCATEGORIES_BY_PARENT,
  getTaxonomyEntry,
};

/**
 * Returns the given category id plus the ids of all ACTIVE descendant categories.
 * Caller is responsible for calling dbConnect() first.
 *
 * @param {import('mongoose').Types.ObjectId|string} rootId
 * @returns {Promise<import('mongoose').Types.ObjectId[]>}
 */
export async function getCategoryTreeIds(rootId) {
  if (!rootId) return [];

  const allActive = await Category.find({ isActive: true })
    .select("_id parent")
    .lean();

  const childrenByParent = new Map();
  for (const cat of allActive) {
    if (!cat.parent) continue;
    const key = cat.parent.toString();
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key).push(cat._id);
  }

  const result = [rootId];
  const visited = new Set([rootId.toString()]);
  const queue = [rootId.toString()];

  while (queue.length > 0) {
    const current = queue.shift();
    for (const childId of childrenByParent.get(current) || []) {
      const key = childId.toString();
      if (visited.has(key)) continue;
      visited.add(key);
      result.push(childId);
      queue.push(key);
    }
  }

  return result;
}

/**
 * Resolves all MongoDB Category ObjectIds that correspond to a given category/collection slug,
 * including taxonomy alias mappings and child category trees.
 */
export async function resolveCategoryIdsForSlug(slug) {
  if (!slug) return [];
  const normalized = String(slug).trim().toLowerCase();
  const entry = getTaxonomyEntry(normalized);
  const slugsToLookup = entry ? entry.matchSlugs : [normalized];

  const matchingDocs = await Category.find({
    slug: { $in: slugsToLookup },
    isActive: true,
  })
    .select("_id")
    .lean();

  if (matchingDocs.length === 0) return [];

  const allActive = await Category.find({ isActive: true })
    .select("_id parent")
    .lean();

  const childrenByParent = new Map();
  for (const cat of allActive) {
    if (!cat.parent) continue;
    const key = cat.parent.toString();
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key).push(cat._id);
  }

  const result = [];
  const visited = new Set();
  const queue = [];

  for (const doc of matchingDocs) {
    const idStr = doc._id.toString();
    if (!visited.has(idStr)) {
      visited.add(idStr);
      result.push(doc._id);
      queue.push(idStr);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift();
    for (const childId of childrenByParent.get(current) || []) {
      const key = childId.toString();
      if (visited.has(key)) continue;
      visited.add(key);
      result.push(childId);
      queue.push(key);
    }
  }

  return result;
}
