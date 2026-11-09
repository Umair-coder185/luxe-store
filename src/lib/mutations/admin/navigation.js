import dbConnect from '@/lib/db';
import NavigationMenu from '@/models/NavigationMenu';
import { revalidateTag } from 'next/cache';

export async function createNavigationItem(data) {
  await dbConnect();
  
  // Basic check for valid ObjectIds if CATEGORY_BRANDS is used
  if (data.type === 'MEGA_MENU' && data.sections) {
    data.sections.forEach(section => {
      if (section.sourceType === 'CATEGORY_BRANDS' && section.category === '') {
        section.category = null;
      }
    });
  }

  const navItem = await NavigationMenu.create(data);
  revalidateTag('navigation');
  return { success: true, id: navItem._id.toString() };
}

export async function updateNavigationItem(id, data) {
  await dbConnect();
  
  if (data.type === 'MEGA_MENU' && data.sections) {
    data.sections.forEach(section => {
      if (section.sourceType === 'CATEGORY_BRANDS' && section.category === '') {
        section.category = null;
      }
    });
  }

  const navItem = await NavigationMenu.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!navItem) throw new Error("Navigation item not found");
  
  revalidateTag('navigation');
  return { success: true, id: navItem._id.toString() };
}

export async function deleteNavigationItem(id) {
  await dbConnect();
  const navItem = await NavigationMenu.findByIdAndDelete(id);
  if (!navItem) throw new Error("Navigation item not found");
  
  revalidateTag('navigation');
  return { success: true };
}

export async function syncCuratedNavigation() {
  await dbConnect();

  // 1. Remove obsolete menus (WOMEN, MEN, HANDBAGS, etc.)
  await NavigationMenu.deleteMany({
    label: { $in: ['WOMEN', 'MEN', 'HANDBAGS', 'NEW ARRIVALS', 'MAGAZINE', 'EDITS', 'CONSIGN'] },
  });

  // 2. Canonical 8 Trading In Style luxury menus
  const curatedMenus = [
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
          links: [
            { label: 'Shop All', href: '/new-arrivals' },
            { label: 'New This Week', href: '/new-arrivals?range=week' },
            { label: 'New This Month', href: '/new-arrivals?range=month' },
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
          links: [
            { label: 'Designers A-Z', href: '/designers' },
            { label: 'Shop All', href: '/products' },
          ],
        },
        {
          label: 'TRENDING',
          sourceType: 'STATIC_LINKS',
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
          links: [
            { label: 'Shop All', href: '/collections/bags' },
            { label: 'Just In', href: '/new-arrivals?category=bags' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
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
          sourceType: 'STATIC_LINKS',
          links: [
            { label: 'Balenciaga', href: '/brands/balenciaga' },
            { label: 'Bottega Veneta', href: '/brands/bottega-veneta' },
            { label: 'Chanel', href: '/brands/chanel' },
            { label: 'Fendi', href: '/brands/fendi' },
            { label: 'Gucci', href: '/brands/gucci' },
            { label: 'Loewe', href: '/brands/loewe' },
            { label: 'Louis Vuitton', href: '/brands/louis-vuitton' },
          ],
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
          links: [
            { label: 'Shop All', href: '/collections/shoes' },
            { label: 'Just In', href: '/new-arrivals?category=shoes' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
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
          sourceType: 'STATIC_LINKS',
          links: [
            { label: 'Chanel', href: '/brands/chanel' },
            { label: 'Christian Dior', href: '/brands/christian-dior' },
            { label: 'Jimmy Choo', href: '/brands/jimmy-choo' },
            { label: 'Manolo Blahnik', href: '/brands/manolo-blahnik' },
            { label: 'Prada', href: '/brands/prada' },
          ],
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
          links: [
            { label: 'Shop All', href: '/collections/accessories' },
            { label: 'Just In', href: '/new-arrivals?category=accessories' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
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
          sourceType: 'STATIC_LINKS',
          links: [
            { label: 'Cartier', href: '/brands/cartier' },
            { label: 'Chanel', href: '/brands/chanel' },
            { label: 'Christian Dior', href: '/brands/christian-dior' },
            { label: 'Hermès', href: '/brands/hermes' },
            { label: 'Tiffany & Co.', href: '/brands/tiffany-co' },
          ],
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
          links: [
            { label: 'Shop All', href: '/collections/clothing' },
            { label: 'Just In', href: '/new-arrivals?category=clothing' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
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
          sourceType: 'STATIC_LINKS',
          links: [
            { label: 'Alexander McQueen', href: '/brands/alexander-mcqueen' },
            { label: 'Balenciaga', href: '/brands/balenciaga' },
            { label: 'Chanel', href: '/brands/chanel' },
            { label: 'Prada', href: '/brands/prada' },
            { label: 'Zimmermann', href: '/brands/zimmermann' },
          ],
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
          links: [
            { label: 'Shop All', href: '/watches' },
            { label: 'Fine Horology', href: '/watches' },
          ],
        },
        {
          label: 'CATEGORIES',
          sourceType: 'STATIC_LINKS',
          links: [
            { label: 'Analog Quartz Watches', href: '/collections/analog-quartz-watches' },
            { label: 'Digital Sports Watches', href: '/collections/digital-sports-watches' },
            { label: 'Personalized Watches', href: '/collections/personalized-watches' },
          ],
        },
        {
          label: 'DESIGNER',
          sourceType: 'STATIC_LINKS',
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

  for (const item of curatedMenus) {
    await NavigationMenu.findOneAndUpdate(
      { label: item.label },
      { $set: item },
      { upsert: true, new: true }
    );
  }

  revalidateTag('navigation');
  return { success: true, count: curatedMenus.length };
}
