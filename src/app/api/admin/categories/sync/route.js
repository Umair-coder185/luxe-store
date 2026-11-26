import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { syncSiteCategories } from '@/lib/mutations/admin/categories';

export async function POST(request) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  try {
    const result = await syncSiteCategories();
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    console.error('[Admin Categories Sync Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to sync categories' }, { status: 500 });
  }
}

