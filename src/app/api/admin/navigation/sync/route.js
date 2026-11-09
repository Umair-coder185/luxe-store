import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { syncCuratedNavigation } from '@/lib/mutations/admin/navigation';

export async function POST(request) {
  try {
    const { user, error: authError } = await requireAdmin(request);
    if (authError) return authError;

    const result = await syncCuratedNavigation();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Navigation Sync Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

