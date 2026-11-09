import dbConnect from "@/lib/db";
import Brand from "@/models/Brand";
import Product from "@/models/Product";

export function serializeBrand(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description || null,
    logo: doc.logo && doc.logo.url ? { url: doc.logo.url } : null,
  };
}

export async function getBrands() {
  try {
    await dbConnect();

    // Only show brands that contain real (non-seed) active products
    let activeBrandIds = await Product.distinct("brand", {
      isActive: true,
      "images.0.url": { $not: /picsum\.photos/i },
    });

    // Fallback if all products in DB are seed products
    if (!activeBrandIds || activeBrandIds.length === 0) {
      activeBrandIds = await Product.distinct("brand", { isActive: true });
    }

    const docs = await Brand.find({
      isActive: true,
      _id: { $in: activeBrandIds },
    })
      .sort({ name: 1 })
      .lean();

    return docs.map(serializeBrand);
  } catch (error) {
    console.error("[Storefront] getBrands error:", error?.message || error);
    return [];
  }
}

export async function getHomepageBrands(limit = 8) {
  try {
    await dbConnect();

    const [activeBrands, latestByBrand] = await Promise.all([
      Brand.find({ isActive: true }).sort({ createdAt: -1 }).lean(),
      Product.aggregate([
        {
          $match: {
            isActive: true,
            "images.0.url": { $not: /picsum\.photos/i },
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$brand",
            latestProductAt: { $first: "$createdAt" },
          },
        },
        { $sort: { latestProductAt: -1 } },
      ]),
    ]);

    const brandMap = new Map(
      activeBrands.map((b) => [b._id.toString(), b])
    );

    const result = [];
    const usedIds = new Set();

    for (const entry of latestByBrand) {
      if (!entry._id) continue;
      const brandId = entry._id.toString();
      const brandDoc = brandMap.get(brandId);
      if (!brandDoc || usedIds.has(brandId)) continue;

      result.push(serializeBrand(brandDoc));
      usedIds.add(brandId);

      if (result.length >= limit) break;
    }

    return result;
  } catch (error) {
    console.error("[Storefront] getHomepageBrands error:", error?.message || error);
    return [];
  }
}

const KNOWN_LUXURY_DESIGNERS = {
  balenciaga: "Balenciaga",
  "bottega-veneta": "Bottega Veneta",
  chanel: "Chanel",
  fendi: "Fendi",
  gucci: "Gucci",
  loewe: "Loewe",
  "louis-vuitton": "Louis Vuitton",
  "miu-miu": "Miu Miu",
  prada: "Prada",
  "saint-laurent": "Saint Laurent",
  "christian-dior": "Christian Dior",
  dior: "Dior",
  "jimmy-choo": "Jimmy Choo",
  "manolo-blahnik": "Manolo Blahnik",
  cartier: "Cartier",
  hermes: "Hermès",
  "tiffany-co": "Tiffany & Co.",
  "alexander-mcqueen": "Alexander McQueen",
  zimmermann: "Zimmermann",
  rolex: "Rolex",
  "patek-philippe": "Patek Philippe",
  "audemars-piguet": "Audemars Piguet",
  omega: "Omega",
};

export async function getBrandBySlug(slug) {
  if (!slug) return null;
  const normalized = String(slug).trim().toLowerCase();

  try {
    await dbConnect();
    const doc = await Brand.findOne({ slug: normalized, isActive: true }).lean();
    if (doc) {
      return serializeBrand(doc);
    }
  } catch (error) {
    console.error(`[Storefront] getBrandBySlug DB query error for "${slug}":`, error?.message || error);
  }

  if (KNOWN_LUXURY_DESIGNERS[normalized]) {
    return {
      id: `designer-${normalized}`,
      name: KNOWN_LUXURY_DESIGNERS[normalized],
      slug: normalized,
      description: null,
      logo: null,
    };
  }

  return null;
}
