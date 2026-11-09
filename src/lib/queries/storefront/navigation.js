import dbConnect from '@/lib/db';
import NavigationMenu from '@/models/NavigationMenu';
import Product from '@/models/Product';
import Category from '@/models/Category';
import Brand from '@/models/Brand';
import { unstable_cache } from 'next/cache';
import { getCategoryTreeIds, resolveCategoryIdsForSlug } from '@/lib/queries/storefront/categoryTree';

const MAX_DESIGNERS_PER_SECTION = 8;
const SEED_IMAGE_PATTERN = /picsum\.photos/i;

// Strictly exclude outdated or explicitly forbidden tabs
const FORBIDDEN_LABELS = new Set(['WOMEN', 'MEN', 'EDITS', 'CONSIGN']);

function isForbiddenLabel(label) {
  if (!label) return false;
  return FORBIDDEN_LABELS.has(String(label).trim().toUpperCase());
}

/**
 * Finds the newest active product image within the given filter,
 * preferring real (non-seed) product photography.
 */
async function findNewestProductImage(baseFilter = {}, excludeUrls = new Set()) {
  try {
    const candidates = await Product.find({
      ...baseFilter,
      isActive: true,
      'images.0.url': { $exists: true },
    })
      .sort({ createdAt: -1 })
      .limit(12)
      .select('images createdAt')
      .lean();

    const usable = candidates
      .map((p) => p.images?.[0]?.url)
      .filter((url) => url && !excludeUrls.has(url));

    return usable.find((url) => !SEED_IMAGE_PATTERN.test(url)) || usable[0] || null;
  } catch (error) {
    console.error('findNewestProductImage error:', error);
    return null;
  }
}

/**
 * Finds active brands for a category tree. If none found in DB yet, returns fallback list.
 */
async function fetchBrandsForCategory(categorySlug, fallbackNames = []) {
  try {
    const categoryIds = await resolveCategoryIdsForSlug(categorySlug);
    if (categoryIds.length > 0) {
      const activeBrands = await Product.aggregate([
        { $match: { category: { $in: categoryIds }, isActive: true } },
        { $group: { _id: '$brand' } },
        { $lookup: { from: 'brands', localField: '_id', foreignField: '_id', as: 'brandDetails' } },
        { $unwind: '$brandDetails' },
        { $match: { 'brandDetails.isActive': true } },
        { $sort: { 'brandDetails.name': 1 } },
        { $limit: MAX_DESIGNERS_PER_SECTION },
      ]);

      if (activeBrands.length > 0) {
        return activeBrands.map((b) => ({
          name: b.brandDetails.name,
          href: `/brands/${b.brandDetails.slug}`,
        }));
      }
    }
  } catch (error) {
    console.error(`fetchBrandsForCategory error for "${categorySlug}":`, error);
  }

  return fallbackNames.map((name) => ({
    name,
    href: `/brands/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
  }));
}

/**
 * Finds top trending brands from the database, falling back to iconic luxury houses.
 */
async function fetchTrendingBrands() {
  try {
    const activeBrands = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$brand', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: MAX_DESIGNERS_PER_SECTION },
      { $lookup: { from: 'brands', localField: '_id', foreignField: '_id', as: 'brandDetails' } },
      { $unwind: '$brandDetails' },
      { $match: { 'brandDetails.isActive': true } },
    ]);

    if (activeBrands.length > 0) {
      return activeBrands.map((b) => ({
        name: b.brandDetails.name,
        href: `/brands/${b.brandDetails.slug}`,
      }));
    }

    const brandDocs = await Brand.find({ isActive: true })
      .sort({ name: 1 })
      .limit(MAX_DESIGNERS_PER_SECTION)
      .select('name slug')
      .lean();

    if (brandDocs.length > 0) {
      return brandDocs.map((b) => ({
        name: b.name,
        href: `/brands/${b.slug}`,
      }));
    }
  } catch (error) {
    console.error('fetchTrendingBrands error:', error);
  }

  return [
    { name: 'Balenciaga', href: '/brands/balenciaga' },
    { name: 'Bottega Veneta', href: '/brands/bottega-veneta' },
    { name: 'Chanel', href: '/brands/chanel' },
    { name: 'Louis Vuitton', href: '/brands/louis-vuitton' },
    { name: 'Miu Miu', href: '/brands/miu-miu' },
    { name: 'Prada', href: '/brands/prada' },
    { name: 'Saint Laurent', href: '/brands/saint-laurent' },
    { name: 'Gucci', href: '/brands/gucci' },
  ];
}

/**
 * Builds the complete Trading In Style luxury navigation structure.
 * Uses /collections/[slug] URLs matching https://www.tradinginstyle.com/collections/...
 */
async function buildCuratedNavigation(usedImageUrls = new Set()) {
  // 1. JUST IN
  const justInImage = await findNewestProductImage({}, usedImageUrls);
  if (justInImage) usedImageUrls.add(justInImage);

  // 2. DESIGNERS
  const trendingBrands = await fetchTrendingBrands();
  const designersImage = await findNewestProductImage({}, usedImageUrls);
  if (designersImage) usedImageUrls.add(designersImage);

  // 3. BAGS
  const bagBrands = await fetchBrandsForCategory('bags', [
    'Balenciaga',
    'Bottega Veneta',
    'Chanel',
    'Fendi',
    'Gucci',
    'Loewe',
    'Louis Vuitton',
  ]);
  const bagCategories = [
    { name: 'Shop All', href: '/collections/bags' },
    { name: 'Clutches', href: '/collections/clutches' },
    { name: 'Cross-Body', href: '/collections/cross-body' },
    { name: 'Evening Bags', href: '/collections/evening-bags' },
    { name: 'Mini Bags', href: '/collections/mini-bags' },
    { name: 'Shoulder Bags', href: '/collections/shoulder-bags' },
    { name: 'Tote Bags', href: '/collections/tote-bags' },
  ];
  let bagImage = null;
  try {
    const bagIds = await resolveCategoryIdsForSlug('bags');
    if (bagIds.length > 0) {
      bagImage = await findNewestProductImage({ category: { $in: bagIds } }, usedImageUrls);
    }
  } catch (err) {
    console.error('bagImage error:', err);
  }
  if (!bagImage) bagImage = await findNewestProductImage({}, usedImageUrls);
  if (bagImage) usedImageUrls.add(bagImage);

  // 4. SHOES
  const shoeBrands = await fetchBrandsForCategory('shoes', [
    'Chanel',
    'Christian Dior',
    'Jimmy Choo',
    'Manolo Blahnik',
    'Prada',
    'Saint Laurent',
  ]);
  const shoeCategories = [
    { name: 'Shop All', href: '/collections/shoes' },
    { name: 'Boots', href: '/collections/boots' },
    { name: 'Heels', href: '/collections/heels' },
    { name: 'Flats', href: '/collections/flats' },
    { name: 'Sandals', href: '/collections/sandals' },
    { name: 'Sneakers', href: '/collections/sneakers' },
  ];
  let shoeImage = null;
  try {
    const shoeIds = await resolveCategoryIdsForSlug('shoes');
    if (shoeIds.length > 0) {
      shoeImage = await findNewestProductImage({ category: { $in: shoeIds } }, usedImageUrls);
    }
  } catch (err) {
    console.error('shoeImage error:', err);
  }
  if (!shoeImage) shoeImage = await findNewestProductImage({}, usedImageUrls);
  if (shoeImage) usedImageUrls.add(shoeImage);

  // 5. ACCESSORIES
  const accessoryBrands = await fetchBrandsForCategory('accessories', [
    'Bottega Veneta',
    'Cartier',
    'Chanel',
    'Hermès',
    'Louis Vuitton',
    'Tiffany & Co.',
  ]);
  const accessoryCategories = [
    { name: 'Shop All', href: '/collections/accessories' },
    { name: 'Belts', href: '/collections/belts' },
    { name: 'Jewellery', href: '/collections/jewellery' },
    { name: 'Scarves', href: '/collections/scarves' },
    { name: 'Sunglasses', href: '/collections/sunglasses' },
    { name: 'Wallets', href: '/collections/wallets' },
  ];
  let accessoryImage = null;
  try {
    const accIds = await resolveCategoryIdsForSlug('accessories');
    if (accIds.length > 0) {
      accessoryImage = await findNewestProductImage({ category: { $in: accIds } }, usedImageUrls);
    }
  } catch (err) {
    console.error('accessoryImage error:', err);
  }
  if (!accessoryImage) accessoryImage = await findNewestProductImage({}, usedImageUrls);
  if (accessoryImage) usedImageUrls.add(accessoryImage);

  // 6. CLOTHING
  const clothingBrands = await fetchBrandsForCategory('clothing', [
    'Alexander McQueen',
    'Balenciaga',
    'Chanel',
    'Dior',
    'Gucci',
    'Prada',
    'Zimmermann',
  ]);
  const clothingCategories = [
    { name: 'Shop All', href: '/collections/clothing' },
    { name: 'Dresses', href: '/collections/dresses' },
    { name: 'Jackets & Coats', href: '/collections/jackets-coats' },
    { name: 'Knitwear', href: '/collections/knitwear' },
    { name: 'Tops', href: '/collections/tops' },
    { name: 'Trousers & Skirts', href: '/collections/trousers-skirts' },
  ];
  let clothingImage = null;
  try {
    const clothIds = await resolveCategoryIdsForSlug('clothing');
    if (clothIds.length > 0) {
      clothingImage = await findNewestProductImage({ category: { $in: clothIds } }, usedImageUrls);
    }
  } catch (err) {
    console.error('clothingImage error:', err);
  }
  if (!clothingImage) clothingImage = await findNewestProductImage({}, usedImageUrls);
  if (clothingImage) usedImageUrls.add(clothingImage);

  // 7. WATCHES
  let watchImage = null;
  try {
    const watchIds = await resolveCategoryIdsForSlug('watches');
    if (watchIds.length > 0) {
      watchImage = await findNewestProductImage({ category: { $in: watchIds } }, usedImageUrls);
    }
  } catch (err) {
    console.error('watchImage error:', err);
  }
  if (!watchImage) watchImage = await findNewestProductImage({}, usedImageUrls);
  if (watchImage) usedImageUrls.add(watchImage);

  return [
    {
      id: 'nav-just-in',
      name: 'JUST IN',
      href: '/new-arrivals',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/new-arrivals' },
            { name: 'New This Week', href: '/new-arrivals?period=week' },
            { name: 'New This Month', href: '/new-arrivals?period=month' },
          ],
        },
      ],
      featured: justInImage
        ? {
            imageUrl: justInImage,
            label: 'New This Week',
            href: '/new-arrivals?period=week',
          }
        : null,
    },
    {
      id: 'nav-designers',
      name: 'DESIGNERS',
      href: '/designers',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Designers A-Z', href: '/designers' },
            { name: 'Shop All', href: '/brands' },
          ],
        },
        {
          title: 'TRENDING',
          items: trendingBrands,
        },
      ],
      featured: designersImage
        ? {
            imageUrl: designersImage,
            label: 'Designers A–Z',
            href: '/designers',
          }
        : null,
    },
    {
      id: 'nav-bags',
      name: 'BAGS',
      href: '/collections/bags',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/collections/bags' },
            { name: 'Just In', href: '/new-arrivals?category=bags' },
          ],
        },
        {
          title: 'CATEGORIES',
          items: bagCategories,
        },
        {
          title: 'DESIGNER',
          items: bagBrands,
        },
      ],
      featured: bagImage
        ? {
            imageUrl: bagImage,
            label: 'Just In Bags',
            href: '/new-arrivals?category=bags',
          }
        : null,
    },
    {
      id: 'nav-shoes',
      name: 'SHOES',
      href: '/collections/shoes',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/collections/shoes' },
            { name: 'Just In', href: '/new-arrivals?category=shoes' },
          ],
        },
        {
          title: 'CATEGORIES',
          items: shoeCategories,
        },
        {
          title: 'DESIGNER',
          items: shoeBrands,
        },
      ],
      featured: shoeImage
        ? {
            imageUrl: shoeImage,
            label: 'Just In Shoes',
            href: '/new-arrivals?category=shoes',
          }
        : null,
    },
    {
      id: 'nav-accessories',
      name: 'ACCESSORIES',
      href: '/collections/accessories',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/collections/accessories' },
            { name: 'Just In', href: '/new-arrivals?category=accessories' },
          ],
        },
        {
          title: 'CATEGORIES',
          items: accessoryCategories,
        },
        {
          title: 'DESIGNER',
          items: accessoryBrands,
        },
      ],
      featured: accessoryImage
        ? {
            imageUrl: accessoryImage,
            label: 'Just In Accessories',
            href: '/new-arrivals?category=accessories',
          }
        : null,
    },
    {
      id: 'nav-clothing',
      name: 'CLOTHING',
      href: '/collections/clothing',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/collections/clothing' },
            { name: 'Just In', href: '/new-arrivals?category=clothing' },
          ],
        },
        {
          title: 'CATEGORIES',
          items: clothingCategories,
        },
        {
          title: 'DESIGNER',
          items: clothingBrands,
        },
      ],
      featured: clothingImage
        ? {
            imageUrl: clothingImage,
            label: 'Just In Clothing',
            href: '/new-arrivals?category=clothing',
          }
        : null,
    },
    {
      id: 'nav-watches',
      name: 'WATCHES',
      href: '/watches',
      hasDropdown: true,
      megaMenu: [
        {
          title: 'SHOP BY',
          items: [
            { name: 'Shop All', href: '/watches' },
            { name: 'Just In', href: '/new-arrivals?category=watches' },
          ],
        },
        {
          title: 'CATEGORIES',
          items: [
            { name: 'Chronographs', href: '/watches?type=chronograph' },
            { name: 'Dress Watches', href: '/watches?type=dress' },
            { name: 'Sports & Dive', href: '/watches?type=sports' },
          ],
        },
        {
          title: 'MAISON',
          items: [
            { name: 'Rolex', href: '/brands/rolex' },
            { name: 'Patek Philippe', href: '/brands/patek-philippe' },
            { name: 'Audemars Piguet', href: '/brands/audemars-piguet' },
            { name: 'Cartier', href: '/brands/cartier' },
            { name: 'Omega', href: '/brands/omega' },
          ],
        },
      ],
      featured: watchImage
        ? {
            imageUrl: watchImage,
            label: 'Fine Horology',
            href: '/watches',
          }
        : null,
    },
    {
      id: 'nav-blog',
      name: 'BLOG',
      href: '/blog',
      hasDropdown: false,
      megaMenu: [],
      featured: null,
    },
  ];
}

async function fetchNavigationData() {
  try {
    await dbConnect();

    const menus = await NavigationMenu.find({
      isVisible: true,
    })
      .sort({ order: 1 })
      .lean();

    const validDbMenus = menus.filter((m) => !isForbiddenLabel(m.label));

    const hasTradingInStyleMenus = validDbMenus.some((m) =>
      ['JUST IN', 'BAGS', 'SHOES', 'ACCESSORIES', 'CLOTHING'].includes(String(m.label).trim().toUpperCase())
    );

    if (!hasTradingInStyleMenus) {
      return buildCuratedNavigation();
    }

    const resolvedMenus = [];
    const usedImageUrls = new Set();

    for (const menu of validDbMenus) {
      const resolvedMenu = {
        id: menu._id.toString(),
        name: menu.label,
        href: menu.href || '#',
        hasDropdown: menu.type === 'MEGA_MENU',
        megaMenu: [],
        featured: null,
      };

      if (menu.type === 'MEGA_MENU' && menu.sections) {
        for (const section of menu.sections) {
          const resolvedSection = {
            title: section.label,
            items: [],
          };

          if (section.sourceType === 'STATIC_LINKS') {
            resolvedSection.items = (section.links || []).map((link) => ({
              name: link.label,
              href: link.href,
            }));
          } else if (section.sourceType === 'CATEGORY_BRANDS' && section.category) {
            const categoryIds = await getCategoryTreeIds(section.category);
            const activeBrands = await Product.aggregate([
              { $match: { category: { $in: categoryIds }, isActive: true } },
              { $group: { _id: '$brand' } },
              { $lookup: { from: 'brands', localField: '_id', foreignField: '_id', as: 'brandDetails' } },
              { $unwind: '$brandDetails' },
              { $match: { 'brandDetails.isActive': true } },
              { $sort: { 'brandDetails.name': 1 } },
              { $limit: MAX_DESIGNERS_PER_SECTION },
            ]);

            if (activeBrands.length > 0) {
              resolvedSection.items = activeBrands.map((b) => ({
                name: b.brandDetails.name,
                href: `/brands/${b.brandDetails.slug}`,
              }));
            }
          }

          if (resolvedSection.items.length > 0) {
            resolvedMenu.megaMenu.push(resolvedSection);
          }
        }

        const featuredImg = await findNewestProductImage({}, usedImageUrls);
        if (featuredImg) {
          usedImageUrls.add(featuredImg);
          resolvedMenu.featured = {
            imageUrl: featuredImg,
            label: `${menu.label}`,
            href: menu.href || '/new-arrivals',
          };
        }
      }

      resolvedMenus.push(resolvedMenu);
    }

    return resolvedMenus;
  } catch (error) {
    console.error('[Storefront] fetchNavigationData error, falling back to curated navigation:', error?.message || error);
    return buildCuratedNavigation();
  }
}

export const getStorefrontNavigation = unstable_cache(
  fetchNavigationData,
  ['storefront-navigation-v3'],
  {
    revalidate: 120,
    tags: ['navigation', 'products', 'brands', 'categories'],
  }
);
