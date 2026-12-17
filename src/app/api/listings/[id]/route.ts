import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as any;
    if (!row) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    const listing = {
      ...row,
      vendorVerified: row.vendorVerified === 1,
      isDemo: row.isDemo === 1,
      deliveryAvailable: row.deliveryAvailable === 1,
      isPopular: row.isPopular === 1,
      eventCategories: typeof row.eventCategories === 'string' ? JSON.parse(row.eventCategories) : row.eventCategories,
      images: typeof row.images === 'string' ? JSON.parse(row.images) : row.images,
      features: typeof row.features === 'string' ? JSON.parse(row.features) : row.features,
      tags: typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags,
    };

    return NextResponse.json({ success: true, listing });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const { id } = await params;
    const body = await req.json();

    const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as any;
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    // Ownership check
    if (user.role !== 'admin' && (user.role !== 'vendor' || existing.vendorId !== user.vendorId)) {
      return NextResponse.json({ success: false, error: 'Unauthorized to modify this listing' }, { status: 403 });
    }

    const {
      title,
      price,
      priceUnit,
      pricingType,
      city,
      area,
      description,
      capacity,
    } = body;

    db.prepare(`
      UPDATE listings SET
        title = COALESCE(?, title),
        price = COALESCE(?, price),
        priceUnit = COALESCE(?, priceUnit),
        pricingType = COALESCE(?, pricingType),
        city = COALESCE(?, city),
        area = COALESCE(?, area),
        description = COALESCE(?, description),
        capacity = COALESCE(?, capacity)
      WHERE id = ?
    `).run(
      title,
      price !== undefined ? Number(price) : null,
      priceUnit,
      pricingType,
      city,
      area,
      description,
      capacity !== undefined ? Number(capacity) : null,
      id
    );

    const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
    return NextResponse.json({ success: true, listing: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const { id } = await params;

    const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as any;
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    // Ownership check
    if (user.role !== 'admin' && (user.role !== 'vendor' || existing.vendorId !== user.vendorId)) {
      return NextResponse.json({ success: false, error: 'Unauthorized to delete this listing' }, { status: 403 });
    }

    db.prepare('DELETE FROM listings WHERE id = ?').run(id);

    return NextResponse.json({ success: true, message: 'Listing removed successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
