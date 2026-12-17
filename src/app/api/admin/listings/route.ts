import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getDB } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const db = getDB();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || '';
    const status = searchParams.get('status') || '';
    const category = searchParams.get('category') || '';

    const conditions: string[] = [];
    const params: any[] = [];

    if (search) {
      conditions.push(`(l.title LIKE ? OR l.vendorName LIKE ? OR l.city LIKE ? OR l.area LIKE ?)`);
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }
    if (type) { conditions.push(`l.pricingType = ?`); params.push(type); }
    if (status) { conditions.push(`l.status = ?`); params.push(status); }
    if (category) { conditions.push(`l.category = ?`); params.push(category); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const listings = db.prepare(`
      SELECT
        l.id, l.title, l.pricingType, l.category, l.city, l.area, l.price, l.priceUnit,
        l.status, l.createdAt, l.images, l.vendorId, l.vendorName,
        (SELECT COUNT(*) FROM bookings WHERE itemId = l.id) AS bookingCount,
        (SELECT COUNT(*) FROM purchases WHERE itemId = l.id) AS orderCount,
        (SELECT COUNT(*) FROM rentals WHERE itemId = l.id) AS rentalCount
      FROM listings l
      ${where}
      ORDER BY l.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as any[];

    const totalRow = db.prepare(`
      SELECT COUNT(DISTINCT l.id) as cnt
      FROM listings l
      ${where}
    `).get(...params) as any;

    const stats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN status = 'draft' OR status = 'pending' THEN 1 ELSE 0 END) AS draft,
        SUM(CASE WHEN status = 'archived' OR status = 'suspended' THEN 1 ELSE 0 END) AS suspended,
        SUM(CASE WHEN pricingType = 'book' THEN 1 ELSE 0 END) AS services,
        SUM(CASE WHEN pricingType = 'buy' THEN 1 ELSE 0 END) AS products,
        SUM(CASE WHEN pricingType = 'rent' THEN 1 ELSE 0 END) AS rentals
      FROM listings
    `).get() as any;

    return NextResponse.json({
      success: true,
      listings: listings.map((l: any) => ({
        ...l,
        images: l.images ? JSON.parse(l.images) : [],
      })),
      total: totalRow?.cnt || 0,
      stats,
    });
  } catch (err: any) {
    console.error('[ADMIN LISTINGS]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const db = getDB();
    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Missing id or status' }, { status: 400 });
    }

    db.prepare(`UPDATE listings SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).run(status, id);

    return NextResponse.json({ success: true, message: `Listing ${status} successfully` });
  } catch (err: any) {
    console.error('[ADMIN LISTINGS PATCH]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const db = getDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });

    // Use soft deletion / archiving to maintain historical transaction integrity
    db.prepare(`UPDATE listings SET status = 'archived', updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).run(id);

    return NextResponse.json({ success: true, message: 'Listing archived successfully' });
  } catch (err: any) {
    console.error('[ADMIN LISTINGS DELETE]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
