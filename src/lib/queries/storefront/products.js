import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Brand from "@/models/Brand";
import Collection from "@/models/Collection";
import { resolvePricingForProducts, resolvePricingForSingleProduct } from "@/lib/pricing/resolveProductPricing";
import { getCategoryTreeIds, resolveCategoryIdsForSlug, getTaxonomyEntry } from "@/lib/queries/storefront/categoryTree";

export function serializeProductCard(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    price: doc.price, // Legacy price, left for fallback/reference
    compareAtPrice: doc.compareAtPrice || null,
    pricing: doc.pricing || null, // Injected by resolvePricingForProducts
    image: doc.images && doc.images.length > 0 ? { url: doc.images[0].url } : null,
    brand: doc.brand && doc.brand.name ? { name: doc.brand.name, slug: doc.brand.slug } : null,
    stock: doc.stock,
    availability: doc.stock > 0 ? "in-stock" : "out-of-stock",
  };
}

function serializeAttributes(attributes) {
  if (!attributes) return {};
  if (attributes instanceof Map || typeof attributes.entries === 'function') {
    return Object.fromEntries(attributes.entries());
  }
  if (typeof attributes === 'object') {
    return { ...attributes };
  }
  return {};
}

export function serializeProductDetail(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    price: doc.price, // Legacy price
    compareAtPrice: doc.compareAtPrice || null,
    pricing: doc.pricing || null, // Injected by resolvePricingForSingleProduct
    images: (doc.images || []).map(img => ({ url: img.url })),
    brand: doc.brand && doc.brand.name ? { name: doc.brand.name, slug: doc.brand.slug } : null,
    category: doc.category && doc.category.name ? { name: doc.category.name, slug: doc.category.slug } : null,
    collections: (doc.collections || []).map(c => ({ name: c.name, slug: c.slug })),
    stock: doc.stock,
    availability: doc.stock > 0 ? "in-stock" : "out-of-stock",
    attributes: serializeAttributes(doc.attributes),
    variants: (doc.variants || []).map(v => ({
      id: v._id ? v._id.toString() : null,
      size: v.size || null,
      color: v.color || null,
      stock: v.stock,
      availability: v.stock > 0 ? "in-stock" : "out-of-stock",
    })),
  };
}

export async function getProducts(params) {
  try {
    await dbConnect();

  const andConditions = [
    { isActive: true },
    { "images.0.url": { $not: /picsum\.photos/i } },
    { name: { $not: /Signature Handbag$/i } },
  ];
  const targetCategorySlug = params.subCategory || params.category || params.productType || null;

  if (targetCategorySlug) {
    const categoryIds = await resolveCategoryIdsForSlug(targetCategorySlug);
    const taxEntry = getTaxonomyEntry(targetCategorySlug);

    const categoryOrConditions = [];

    if (categoryIds.length > 0) {
      categoryOrConditions.push({ category: { $in: categoryIds } });
    }

    if (taxEntry?.nameRegex) {
      const regex = new RegExp(`\\b${taxEntry.nameRegex}\\b`, "i");
      categoryOrConditions.push({ name: { $regex: regex } });
    }

    if (categoryOrConditions.length === 1) {
      andConditions.push(categoryOrConditions[0]);
    } else if (categoryOrConditions.length > 1) {
      andConditions.push({ $or: categoryOrConditions });
    } else {
      // Slug specified but no matching category IDs or keyword pattern exists -> match nothing
      andConditions.push({ _id: null });
    }
  }

  if (params.period === "week" || params.period === "month") {
    const days = params.period === "week" ? 7 : 30;
    andConditions.push({ createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) } });
  }

  if (params.brand) {
    const brandDoc = await Brand.findOne({ slug: params.brand, isActive: true }).lean();
    if (!brandDoc) {
      return {
        products: [],
        pagination: {
          totalItems: 0,
          totalPages: 0,
          page: params.page,
          limit: params.limit,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };
    }
    andConditions.push({ brand: brandDoc._id });
  }

  if (params.collection) {
    const now = new Date();
    const collectionDoc = await Collection.findOne({
      slug: params.collection,
      isActive: true,
      $and: [
        { $or: [{ startDate: null }, { startDate: { $exists: false } }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: null }, { endDate: { $exists: false } }, { endDate: { $gte: now } }] },
      ],
    }).lean();
    if (!collectionDoc) {
      return {
        products: [],
        pagination: {
          totalItems: 0,
          totalPages: 0,
          page: params.page,
          limit: params.limit,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };
    }
    andConditions.push({ collections: collectionDoc._id });
  }

  if (params.minPrice !== null || params.maxPrice !== null) {
    const priceFilter = {};
    if (params.minPrice !== null) priceFilter.$gte = params.minPrice;
    if (params.maxPrice !== null) priceFilter.$lte = params.maxPrice;
    andConditions.push({ price: priceFilter });
  }

  if (params.availability === "in-stock") {
    andConditions.push({ stock: { $gt: 0 } });
  } else if (params.availability === "out-of-stock") {
    andConditions.push({ stock: { $lte: 0 } });
  }

  if (params.size) {
    const escapedSize = params.size.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({
      $or: [
        { "variants.size": { $regex: `^${escapedSize}$`, $options: "i" } },
        { "attributes.Size": { $regex: escapedSize, $options: "i" } },
      ],
    });
  }

  if (params.color) {
    const escapedColor = params.color.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({
      $or: [
        { "variants.color": { $regex: escapedColor, $options: "i" } },
        { "attributes.Color": { $regex: escapedColor, $options: "i" } },
        { "attributes.Colour": { $regex: escapedColor, $options: "i" } },
        { name: { $regex: escapedColor, $options: "i" } },
      ],
    });
  }

  if (params.q) {
    const escapedQ = params.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({ name: { $regex: escapedQ, $options: "i" } });
  }

  const finalFilter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

  let sortObj = { createdAt: -1 };
  if (params.sort === "date-asc") sortObj = { createdAt: 1, _id: 1 };
  else if (params.sort === "price-asc") sortObj = { price: 1, _id: 1 };
  else if (params.sort === "price-desc") sortObj = { price: -1, _id: 1 };
  else if (params.sort === "name-asc") sortObj = { name: 1, _id: 1 };

  const skip = (params.page - 1) * params.limit;

  const [docs, totalItems] = await Promise.all([
    Product.find(finalFilter)
      .sort(sortObj)
      .skip(skip)
      .limit(params.limit)
      .populate("brand", "name slug")
      .select("name slug price compareAtPrice images brand category collections stock isActive createdAt")
      .lean(),
    Product.countDocuments(finalFilter),
  ]);

  const pricedDocs = await resolvePricingForProducts(docs);

    return {
      products: pricedDocs.map(serializeProductCard),
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / params.limit),
        hasPreviousPage: params.page > 1,
        hasNextPage: params.page * params.limit < totalItems,
      },
    };
  } catch (error) {
    console.error("[Storefront] getProducts error:", error?.message || error);
    return {
      products: [],
      pagination: {
        page: params?.page || 1,
        limit: params?.limit || 12,
        totalItems: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      },
    };
  }
}

export async function getProductBySlug(slug) {
  if (!slug) return null;
  try {
    await dbConnect();
    
    const normalizedSlug = String(slug).toLowerCase().trim();
    const doc = await Product.findOne({ slug: normalizedSlug, isActive: true })
      .populate("brand", "name slug")
      .populate("category", "name slug")
      .populate("collections", "name slug")
      .lean();
      
    if (!doc) return null;
    
    const pricedDoc = await resolvePricingForSingleProduct(doc);
    return serializeProductDetail(pricedDoc);
  } catch (error) {
    console.error(`[Storefront] getProductBySlug error for "${slug}":`, error?.message || error);
    return null;
  }
}

function extractShortDescription(description) {
  if (!description || typeof description !== "string") return null;
  const lines = description
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !line.startsWith("#") &&
        !line.startsWith("✅") &&
        !line.startsWith("🧵") &&
        !line.startsWith("🌟") &&
        !line.startsWith("🎯") &&
        !line.startsWith("✨") &&
        !line.startsWith("💼")
    );
  const firstParagraph = lines[0] || "";
  return firstParagraph.replace(/\*\*/g, "").slice(0, 180) || null;
}

export async function getHeroSpecialOffers(limit = 5) {
  try {
    await dbConnect();

    const docs = await Product.find({
      isActive: true,
      "images.0.url": { $not: /picsum\.photos/i },
    })
      .sort({ createdAt: -1 })
      .limit(36)
      .populate("brand", "name slug")
      .populate("category", "name slug")
      .select(
        "name slug description price compareAtPrice images brand category collections stock isActive createdAt"
      )
      .lean();

    if (!docs.length) return [];

    const pricedDocs = await resolvePricingForProducts(docs);

    const discounted = [];
    const regular = [];

    for (const doc of pricedDocs) {
      const hasPromo = Boolean(doc.pricing?.hasPromotion);
      const hasCompareDiscount =
        doc.compareAtPrice && doc.compareAtPrice > doc.price;
      if (hasPromo || hasCompareDiscount) {
        discounted.push(doc);
      } else {
        regular.push(doc);
      }
    }

    const selected = [...discounted, ...regular].slice(0, limit);

    return selected.map((doc) => {
      const card = serializeProductCard(doc);
      const hasExistingDiscount =
        Boolean(card.pricing?.hasPromotion) ||
        (card.compareAtPrice && card.compareAtPrice > card.price);

      return {
        ...card,
        compareAtPrice: hasExistingDiscount
          ? card.compareAtPrice
          : Math.round(card.price * 1.15),
        category:
          doc.category && doc.category.name
            ? { name: doc.category.name, slug: doc.category.slug }
            : null,
        shortDescription: extractShortDescription(doc.description),
      };
    });
  } catch (error) {
    console.error("[Storefront] getHeroSpecialOffers error:", error?.message || error);
    return [];
  }
}

export async function getNewArrivals(limit = 8) {
  try {
    await dbConnect();
    
    const docs = await Product.find({
      isActive: true,
      "images.0.url": { $not: /picsum\.photos/i },
    })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 24))
      .populate("brand", "name slug")
      .select("name slug price compareAtPrice images brand category collections stock isActive createdAt")
      .lean();
      
    const pricedDocs = await resolvePricingForProducts(docs);
    return pricedDocs.map(serializeProductCard);
  } catch (error) {
    console.error("[Storefront] getNewArrivals error:", error?.message || error);
    return [];
  }
}

export async function getHomepageHandbags(limit = 4, excludeNewArrivalCount = 8) {
  try {
    await dbConnect();

    const [handbagCategories, topNewArrivals] = await Promise.all([
      Category.find({
        isActive: true,
        slug: {
          $in: [
            "women-handbags",
            "handbags",
            "bowler-style-mini-bags",
            "belted-crossbody-bags",
            "slouchy-hobo-totes",
            "men-handbags",
          ],
        },
      })
        .select("_id slug")
        .lean(),
      Product.find({
        isActive: true,
        "images.0.url": { $not: /picsum\.photos/i },
      })
        .sort({ createdAt: -1 })
        .limit(excludeNewArrivalCount)
        .select("_id")
        .lean(),
    ]);

    if (!handbagCategories.length) return [];

    const categoryIds = handbagCategories.map((c) => c._id);
    const newArrivalIds = new Set(topNewArrivals.map((p) => p._id.toString()));

    const docs = await Product.find({
      isActive: true,
      "images.0.url": { $not: /picsum\.photos/i },
      category: { $in: categoryIds },
    })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit + excludeNewArrivalCount, 24))
      .populate("brand", "name slug")
      .select("name slug price compareAtPrice images brand category collections stock isActive createdAt")
      .lean();

    const nonOverlapping = docs.filter((d) => !newArrivalIds.has(d._id.toString()));
    const overlapping = docs.filter((d) => newArrivalIds.has(d._id.toString()));
    const selectedDocs = [...nonOverlapping, ...overlapping].slice(0, limit);

    const pricedDocs = await resolvePricingForProducts(selectedDocs);
    return pricedDocs.map(serializeProductCard);
  } catch (error) {
    console.error("[Storefront] getHomepageHandbags error:", error?.message || error);
    return [];
  }
}

export async function getRelatedProducts({ currentProductId, categorySlug, limit = 4 }) {
  try {
    await dbConnect();
    
    const filter = {
      isActive: true,
      _id: { $ne: currentProductId },
    };
    
    let categoryId = null;
    if (categorySlug) {
      const categoryDoc = await Category.findOne({ slug: categorySlug, isActive: true }).lean();
      if (categoryDoc) {
        categoryId = categoryDoc._id;
        filter.category = categoryId;
      }
    }
    
    const docs = await Product.find(filter)
      .sort({ createdAt: -1 }) // Sort by newest since salesCount is not maintained yet
      .limit(Math.min(limit, 12))
      .populate("brand", "name slug")
      .select("name slug price compareAtPrice images brand category collections stock isActive createdAt")
      .lean();
      
    // If we didn't find enough in the same category, backfill with general products
    if (docs.length < limit && categoryId) {
      const additionalDocs = await Product.find({
        isActive: true,
        _id: { $nin: [currentProductId, ...docs.map(d => d._id)] }
      })
        .sort({ createdAt: -1 })
        .limit(limit - docs.length)
        .populate("brand", "name slug")
        .select("name slug price compareAtPrice images brand category collections stock isActive createdAt")
        .lean();
        
      const pricedDocs = await resolvePricingForProducts([...docs, ...additionalDocs]);
      return pricedDocs.map(serializeProductCard);
    }
      
    const pricedDocs = await resolvePricingForProducts(docs);
    return pricedDocs.map(serializeProductCard);
  } catch (error) {
    console.error("[Storefront] getRelatedProducts error:", error?.message || error);
    return [];
  }
}
