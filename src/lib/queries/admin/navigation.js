import dbConnect from '@/lib/db';
import NavigationMenu from '@/models/NavigationMenu';

export async function getAdminNavigation() {
  await dbConnect();
  let items = await NavigationMenu.find().sort({ order: 1 }).lean();
  
  const hasModernMenus = items.some((i) =>
    ['JUST IN', 'BAGS', 'SHOES', 'ACCESSORIES', 'CLOTHING'].includes(
      String(i.label).trim().toUpperCase()
    )
  );

  // Auto-sync if DB only contains obsolete legacy seed items (e.g. WOMEN, MEN)
  if (!hasModernMenus && items.length > 0) {
    try {
      const { syncCuratedNavigation } = await import('@/lib/mutations/admin/navigation');
      await syncCuratedNavigation();
      items = await NavigationMenu.find().sort({ order: 1 }).lean();
    } catch (syncError) {
      console.error('[Admin] Auto-sync navigation error:', syncError);
    }
  }

  return items.map(item => ({
    ...item,
    _id: item._id.toString(),
    sections: item.sections?.map(sec => ({
      ...sec,
      _id: sec._id?.toString(),
      category: sec.category?.toString() || null,
      links: sec.links?.map(link => ({
        ...link,
        _id: link._id?.toString()
      })) || []
    })) || []
  }));
}

export async function getAdminNavigationItem(id) {
  await dbConnect();
  const item = await NavigationMenu.findById(id).lean();
  if (!item) return null;
  
  return {
    ...item,
    _id: item._id.toString(),
    sections: item.sections?.map(sec => ({
      ...sec,
      _id: sec._id?.toString(),
      category: sec.category?.toString() || null,
      links: sec.links?.map(link => ({
        ...link,
        _id: link._id?.toString()
      })) || []
    })) || []
  };
}
