import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

function parseListingRow(row: any) {
  return {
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
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const city = searchParams.get('city');
    const vendorId = searchParams.get('vendorId');

    let query = 'SELECT * FROM listings WHERE 1=1';
    const params: any[] = [];

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (city && city !== 'All Pakistan') {
      query += ' AND (city = ? OR city = "All Pakistan")';
      params.push(city);
    }

    if (vendorId) {
      query += ' AND vendorId = ?';
      params.push(vendorId);
    }

    query += ' ORDER BY isPopular DESC, rating DESC';

    const rows = db.prepare(query).all(...params);
    const listings = rows.map(parseListingRow);

    return NextResponse.json({ success: true, listings });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    if (user.role !== 'vendor' && user.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Only vendors can create listings' }, { status: 403 });
    }

    const body = await req.json();
    const rawTitle = typeof body?.title === 'string' ? body.title.trim() : '';
    if (!rawTitle) {
      return NextResponse.json({ success: false, error: 'Title is required' }, { status: 400 });
    }

    const {
      title = rawTitle,
      titleUrdu = '',
      category = 'catering',
      eventCategories = ['wedding', 'family'],
      city = user.city || 'Karachi',
      area = 'Main Area',
      price = 10000,
      priceUnit = 'per slot',
      pricingType = 'book',
      images = ['https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80'],
      description = '',
      descriptionUrdu = '',
      features = ['Professional service', '100% Halal certified'],
      capacity = 500,
      tags = [rawTitle.toLowerCase()],
    } = body;

    const newId = `item-${Date.now().toString().slice(-5)}`;
    const now = new Date().toISOString().split('T')[0];
    const vendorId = user.vendorId || 'v1';

    // Find vendor name
    const vendor = db.prepare('SELECT businessName, rating, whatsapp FROM vendors WHERE id = ?').get(vendorId) as any;
    const vendorName = vendor?.businessName || user.name;
    const vendorRating = vendor?.rating || 4.9;
    const vendorWhatsapp = vendor?.whatsapp || '923001234567';

    db.prepare(`
      INSERT INTO listings (
        id, vendorId, vendorName, vendorRating, vendorWhatsapp, vendorVerified, isDemo,
        title, titleUrdu, category, eventCategories, city, area, price, originalPrice,
        priceUnit, pricingType, rating, reviewCount, images, description, descriptionUrdu,
        features, capacity, deliveryAvailable, isPopular, tags, createdAt
      ) VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5.0, 1, ?, ?, ?, ?, ?, 1, 1, ?, ?)
    `).run(
      newId,
      vendorId,
      vendorName,
      vendorRating,
      vendorWhatsapp,
      title,
      titleUrdu,
      category,
      JSON.stringify(eventCategories),
      city,
      area,
      Number(price),
      Math.round(Number(price) * 1.15),
      priceUnit,
      pricingType,
      JSON.stringify(images),
      description,
      descriptionUrdu,
      JSON.stringify(features),
      capacity,
      JSON.stringify(tags),
      now
    );

    const created = parseListingRow(db.prepare('SELECT * FROM listings WHERE id = ?').get(newId));
    return NextResponse.json({ success: true, listing: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
