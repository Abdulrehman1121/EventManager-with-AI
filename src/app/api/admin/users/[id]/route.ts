import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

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

    const user = db.prepare(`
      SELECT id, name, email, phone, role, city, vendorId, vendorStatus, status, createdAt
      FROM users
      WHERE id = ?
    `).get(id) as any;

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Linked vendor if user owns a vendor business
    let linkedVendor = null;
    if (user.vendorId) {
      linkedVendor = db.prepare('SELECT * FROM vendors WHERE id = ?').get(user.vendorId);
    }

    // 1. Customer Bookings
    const bookings = db.prepare(`
      SELECT * FROM bookings WHERE customerId = ? ORDER BY createdAt DESC
    `).all(id);

    // 2. Customer Purchases
    const purchases = db.prepare(`
      SELECT * FROM purchases WHERE customerId = ? ORDER BY createdAt DESC
    `).all(id);

    // 3. Customer Rentals
    const rentals = db.prepare(`
      SELECT * FROM rentals WHERE customerId = ? ORDER BY createdAt DESC
    `).all(id);

    // 4. Invoices
    const rawInvoices = db.prepare(`
      SELECT * FROM invoices WHERE customerId = ? ORDER BY createdAt DESC
    `).all(id);
    const invoices = rawInvoices.map((inv: any) => ({
      ...inv,
      items: inv.itemsJson ? JSON.parse(inv.itemsJson) : [],
    }));

    // 5. Events & AI Plans
    const projects = db.prepare(`
      SELECT * FROM projects WHERE customerId = ? ORDER BY createdAt DESC
    `).all(id);

    // 6. Support Tickets
    const inquiries = db.prepare(`
      SELECT * FROM support_inquiries WHERE email = ? OR phone = ? ORDER BY createdAt DESC
    `).all(user.email, user.phone || '');

    // 7. Audit activity logs
    const activityLogs = db.prepare(`
      SELECT * FROM audit_logs WHERE targetId = ? OR userId = ? ORDER BY createdAt DESC LIMIT 50
    `).all(id, id);

    return NextResponse.json({
      success: true,
      user,
      linkedVendor,
      bookings,
      purchases,
      rentals,
      invoices,
      projects,
      inquiries,
      activityLogs,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
