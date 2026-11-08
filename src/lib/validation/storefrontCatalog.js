export function validateCatalogParams(params = {}) {
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(params.limit, 10) || 24));

  const sort = ["newest", "date-asc", "price-asc", "price-desc", "name-asc"].includes(params.sort)
    ? params.sort
    : "newest";

  const cleanStr = (val) =>
    typeof val === "string" && val.trim() !== "" ? val.trim().substring(0, 100) : null;

  const q = cleanStr(params.q);
  const productType = cleanStr(params.productType);
  const category = cleanStr(params.category);
  const subCategory = cleanStr(params.subCategory);
  const brand = cleanStr(params.brand);
  const collection = cleanStr(params.collection);
  const size = cleanStr(params.size);
  const color = cleanStr(params.color);

  const availability = ["in-stock", "out-of-stock"].includes(params.availability)
    ? params.availability
    : null;

  // "Just In" recency windows used by the navigation (New This Week / New This Month)
  const period = ["week", "month"].includes(params.period) ? params.period : null;

  let minPrice = parseFloat(params.minPrice);
  let maxPrice = parseFloat(params.maxPrice);

  minPrice = !isNaN(minPrice) && minPrice >= 0 ? minPrice : null;
  maxPrice = !isNaN(maxPrice) && maxPrice >= 0 ? maxPrice : null;

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    minPrice = null;
    maxPrice = null;
  }

  return {
    page,
    limit,
    sort,
    q,
    productType,
    category,
    subCategory,
    brand,
    collection,
    size,
    color,
    availability,
    period,
    minPrice,
    maxPrice,
  };
}
