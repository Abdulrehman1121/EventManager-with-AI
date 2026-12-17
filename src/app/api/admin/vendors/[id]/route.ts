import { NextRequest, NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const db = getDB();

    const vendor = db.prepare(`
      SELECT v.*, u.name AS ownerName, u.email, u.phone AS ownerPhone,
             u.id AS userId, u.status AS userStatus
      FROM vendors v
      LEFT JOIN users u ON v.userId = u.id
      WHERE v.id = ?
    `).get(id) as any;

    if (!vendor) {
      return NextResponse.json({ success: false, error: 'Vendor not found' }, { status: 404 });
    }

    // Listings
    const rawListings = db.prepare(`
      SELECT * FROM listings WHERE vendorId = ? ORDER BY createdAt DESC
    `).all(id) as any[];
    const listings = rawListings.map((l: any) => ({
      ...l,
      images: l.images ? JSON.parse(l.images) : [],
    }));

    // Bookings
    const bookings = db.prepare(`
      SELECT b.*,
             COALESCE(u.name, b.customerName) AS customerName,
             COALESCE(l.title, b.itemTitle) AS itemTitle
      FROM bookings b
      LEFT JOIN users u ON b.customerId = u.id
      LEFT JOIN listings l ON b.itemId = l.id
      WHERE b.vendorId = ?
      ORDER BY b.createdAt DESC
    `).all(id) as any[];

    // Purchase orders
    const purchases = db.prepare(`
      SELECT p.*,
             COALESCE(u.name, p.customerName) AS customerName,
             COALESCE(l.title, p.itemTitle) AS itemTitle
      FROM purchases p
      LEFT JOIN users u ON p.customerId = u.id
      LEFT JOIN listings l ON p.itemId = l.id
      WHERE p.vendorId = ?
      ORDER BY p.createdAt DESC
    `).all(id) as any[];

    // Rentals
    const rentals = db.prepare(`
      SELECT r.*,
             COALESCE(u.name, r.customerName) AS customerName,
             COALESCE(l.title, r.itemTitle) AS itemTitle
      FROM rentals r
      LEFT JOIN users u ON r.customerId = u.id
      LEFT JOIN listings l ON r.itemId = l.id
      WHERE r.vendorId = ?
      ORDER BY r.createdAt DESC
    `).all(id) as any[];

    // Invoices
    const invoices = db.prepare(`
      SELECT inv.*,
             COALESCE(u.name, inv.customerName) AS customerName
      FROM invoices inv
      LEFT JOIN users u ON inv.customerId = u.id
      WHERE inv.vendorId = ?
      ORDER BY inv.createdAt DESC
    `).all(id) as any[];

    // Reviews
    const reviews = db.prepare(`
      SELECT r.*,
             r.customerName AS reviewerName
      FROM reviews r
      WHERE r.targetId = ? AND r.targetType = 'vendor'
      ORDER BY r.createdAt DESC
    `).all(id) as any[];

    // Audit logs
    const activityLogs = db.prepare(`
      SELECT * FROM audit_logs WHERE targetId = ? ORDER BY createdAt DESC LIMIT 50
    `).all(id) as any[];

    // Financials
    const bookingGMV = bookings
      .filter((b: any) => ['confirmed', 'completed'].includes(b.status))
      .reduce((acc: number, b: any) => acc + (b.totalAmount || 0), 0);
    const purchaseGMV = purchases
      .filter((p: any) => p.paymentStatus === 'paid')
      .reduce((acc: number, p: any) => acc + (p.totalPrice || 0), 0);
    const rentalGMV = rentals
      .filter((r: any) => r.paymentStatus === 'paid')
      .reduce((acc: number, r: any) => acc + (r.totalAmount || 0), 0);
    const grossRevenue = bookingGMV + purchaseGMV + rentalGMV;
    const commissions = Math.round(grossRevenue * 0.05);
    const netPayout = grossRevenue - commissions;

    const financesObj = {
      grossRevenue,
      grossSales: grossRevenue,
      platformCommission: commissions,
      vendorNet: netPayout,
      commissions,
      netPayout,
      bookingCount: bookings.length,
      orderCount: purchases.length,
      rentalCount: rentals.length,
      activeListings: listings.filter((l: any) => l.status === 'published').length,
      completedBookings: bookings.filter((b: any) => b.status === 'completed').length,
    };

    const vendorPayload = {
      ...vendor,
      business_name: vendor.businessName,
      is_verified: vendor.verified,
    };

    return NextResponse.json({
      success: true,
      vendor: vendorPayload,
      listings,
      bookings,
      purchases,
      rentals,
      invoices,
      reviews,
      activityLogs,
      finances: financesObj,
      financials: financesObj,
    });
  } catch (err: any) {
    console.error('[ADMIN VENDOR DETAIL]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    const body = await req.json();
    const db = getDB();

    const allowed = ['businessName', 'category', 'city', 'area', 'phone', 'whatsapp', 'verified', 'status', 'badge'];
    const sets: string[] = [];
    const vals: any[] = [];

    for (const key of allowed) {
      if (body[key] !== undefined) {
        sets.push(`${key} = ?`);
        vals.push(body[key]);
      }
    }

    if (sets.length === 0) {
      return NextResponse.json({ success: false, error: 'No valid fields to update' }, { status: 400 });
    }

    vals.push(id);
    db.prepare(`UPDATE vendors SET ${sets.join(', ')} WHERE id = ?`).run(...vals);

    // If verified status changed, update corresponding user's vendorStatus
    if (body.verified !== undefined) {
      const v = db.prepare('SELECT userId FROM vendors WHERE id = ?').get(id) as any;
      if (v?.userId) {
        db.prepare('UPDATE users SET vendorStatus = ? WHERE id = ?').run(
          body.verified ? 'approved' : 'rejected',
          v.userId
        );
      }
    }

    return NextResponse.json({ success: true, message: 'Vendor updated successfully' });
  } catch (err: any) {
    console.error('[ADMIN VENDOR UPDATE]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
