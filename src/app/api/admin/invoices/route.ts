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
    const status = searchParams.get('status') || '';

    const conditions: string[] = [];
    const params: any[] = [];

    if (search) {
      conditions.push(`(inv.invoiceNumber LIKE ? OR inv.customerName LIKE ? OR inv.vendorName LIKE ?)`);
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (status) { conditions.push(`inv.paymentStatus = ?`); params.push(status); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const rawInvoices = db.prepare(`
      SELECT inv.*,
             COALESCE(cu.name, inv.customerName) AS customerName,
             COALESCE(cu.email, inv.customerEmail) AS customerEmail,
             COALESCE(vu.businessName, inv.vendorName) AS vendorName
      FROM invoices inv
      LEFT JOIN users cu ON inv.customerId = cu.id
      LEFT JOIN vendors vu ON inv.vendorId = vu.id
      ${where}
      ORDER BY inv.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset) as any[];

    const invoices = rawInvoices.map((inv) => ({
      ...inv,
      items: inv.itemsJson ? JSON.parse(inv.itemsJson) : [],
    }));

    const total = (db.prepare(`
      SELECT COUNT(*) AS cnt
      FROM invoices inv
      ${where}
    `).get(...params) as any)?.cnt || 0;

    const stats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(totalAmount), 0) AS totalRevenue,
        COALESCE(SUM(paidAmount), 0) AS totalCollected,
        COALESCE(SUM(balanceDue), 0) AS totalOutstanding,
        SUM(CASE WHEN paymentStatus='paid' THEN 1 ELSE 0 END) AS paid,
        SUM(CASE WHEN paymentStatus='partial' THEN 1 ELSE 0 END) AS partial,
        SUM(CASE WHEN paymentStatus='unpaid' THEN 1 ELSE 0 END) AS unpaid
      FROM invoices
    `).get();

    return NextResponse.json({ success: true, invoices, total, stats });
  } catch (err: any) {
    console.error('[ADMIN INVOICES]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
