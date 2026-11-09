import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/guards';
import { deletePlaceholderProducts } from '@/lib/mutations/admin/products';

export async function POST(request) {
  try {
    const { user, error: authError } = await requireAdmin(request);
    if (authError) return authError;

    const result = await deletePlaceholderProducts();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Placeholder cleanup error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

