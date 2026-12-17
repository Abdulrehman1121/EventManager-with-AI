import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, hasAdminPermission, hashPassword } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }
    const adminUser = auth.user;

    const { searchParams } = new URL(req.url);
    const view = searchParams.get('view') || 'overview';

    const viewPermissions: Record<string, string> = {
      users: 'manage_users',
      vendors: 'manage_vendors',
      listings: 'manage_listings',
      bookings: 'manage_bookings',
      purchases: 'manage_orders',
      orders: 'manage_orders',
      rentals: 'manage_rentals',
      invoices: 'manage_finances',
      payments: 'manage_finances',
      refunds: 'manage_finances',
      support: 'manage_support',
      audit_logs: 'view_audit_logs',
      content: 'manage_content',
      team: 'manage_team',
    };

    if (view && viewPermissions[view] && !hasAdminPermission(adminUser, viewPermissions[view])) {
      return NextResponse.json({
        success: false,
        error: `Access Denied: Your administrative role does not have permission to view '${view}'.`,
      }, { status: 403 });
    }

    // ──────────────────────────────────────────────
    // 1. OVERVIEW METRICS & LIVE OPERATIONAL WIDGETS
    // ──────────────────────────────────────────────
    if (view === 'overview') {
      const userCount = (db.prepare('SELECT count(*) as c FROM users').get() as any).c;
      const customerCount = (db.prepare("SELECT count(*) as c FROM users WHERE role = 'customer'").get() as any).c;
      const vendorCount = (db.prepare('SELECT count(*) as c FROM vendors').get() as any).c;
      const verifiedVendors = (db.prepare('SELECT count(*) as c FROM vendors WHERE verified = 1').get() as any).c;
      const pendingVerifications = (db.prepare('SELECT count(*) as c FROM vendors WHERE verified = 0').get() as any).c;
      
      const listingCount = (db.prepare('SELECT count(*) as c FROM listings').get() as any).c;
      const activeListings = (db.prepare("SELECT count(*) as c FROM listings WHERE status = 'published'").get() as any).c;
      const pendingListings = (db.prepare("SELECT count(*) as c FROM listings WHERE status = 'pending'").get() as any).c;

      const bookingCount = (db.prepare('SELECT count(*) as c FROM bookings').get() as any).c;
      const pendingQuotations = (db.prepare("SELECT count(*) as c FROM bookings WHERE status IN ('inquiry_submitted', 'vendor_responded')").get() as any).c;
      const purchaseCount = (db.prepare('SELECT count(*) as c FROM purchases').get() as any).c;
      const rentalCount = (db.prepare('SELECT count(*) as c FROM rentals').get() as any).c;
      const activeRentals = (db.prepare("SELECT count(*) as c FROM rentals WHERE rentalStatus = 'active'").get() as any).c;
      const invoiceCount = (db.prepare('SELECT count(*) as c FROM invoices').get() as any).c;

      // GMV & Financials
      const bookingGMV = (db.prepare("SELECT SUM(totalAmount) as s FROM bookings WHERE status IN ('confirmed', 'completed')").get() as any).s || 0;
      const purchaseGMV = (db.prepare("SELECT SUM(totalPrice) as s FROM purchases WHERE paymentStatus = 'paid'").get() as any).s || 0;
      const rentalGMV = (db.prepare("SELECT SUM(totalAmount) as s FROM rentals WHERE paymentStatus = 'paid'").get() as any).s || 0;
      const totalGMV = bookingGMV + purchaseGMV + rentalGMV;
      const platformCommissions = Math.round(totalGMV * 0.05);

      const verifiedPaymentsSum = (db.prepare("SELECT SUM(amount) as s FROM payments WHERE status = 'verified'").get() as any).s || 0;
      const outstandingBalance = (db.prepare("SELECT SUM(balanceDue) as s FROM invoices WHERE paymentStatus != 'paid'").get() as any).s || 0;
      const openSupportTickets = (db.prepare("SELECT count(*) as c FROM support_inquiries WHERE status IN ('new', 'in_progress')").get() as any).c;

      // Recent Bookings (Operational Widget)
      const recentBookings = db.prepare(`
        SELECT id, customerName, customerPhone, vendorId, itemId, itemTitle, eventDate, guestsCount, totalAmount, paidAmount, status, createdAt
        FROM bookings
        ORDER BY createdAt DESC
        LIMIT 6
      `).all();

      // Vendor Approvals Awaiting Attention
      const pendingVendors = db.prepare(`
        SELECT id, businessName, category, city, phone, whatsapp, verified, createdAt
        FROM vendors
        WHERE verified = 0
        ORDER BY createdAt DESC
        LIMIT 6
      `).all();

      // Recent Orders (Purchases & Rentals)
      const recentPurchases = db.prepare(`
        SELECT id, orderNumber, customerName, itemTitle, quantity, totalPrice, orderStatus, createdAt
        FROM purchases
        ORDER BY createdAt DESC
        LIMIT 4
      `).all();

      const recentRentals = db.prepare(`
        SELECT id, rentalNumber, customerName, itemTitle, quantity, totalAmount, rentalStatus, startDate, endDate, createdAt
        FROM rentals
        ORDER BY createdAt DESC
        LIMIT 4
      `).all();

      // Recent Platform Activity (Persisted Audit Logs)
      const recentActivity = db.prepare(`
        SELECT id, userId, userName, action, targetType, targetId, details, createdAt
        FROM audit_logs
        ORDER BY createdAt DESC
        LIMIT 10
      `).all();

      return NextResponse.json({
        success: true,
        metrics: {
          userCount,
          customerCount,
          vendorCount,
          verifiedVendors,
          pendingVerifications,
          listingCount,
          activeListings,
          pendingListings,
          bookingCount,
          pendingQuotations,
          purchaseCount,
          rentalCount,
          activeRentals,
          invoiceCount,
          totalGMV,
          platformCommissions,
          verifiedPaymentsSum,
          outstandingBalance,
          openSupportTickets,
        },
        widgets: {
          recentBookings,
          pendingVendors,
          recentPurchases,
          recentRentals,
          recentActivity,
        },
      });
    }

    // ──────────────────────────────────────────────
    // 2. USERS CRM
    // ──────────────────────────────────────────────
    if (view === 'users') {
      const q = searchParams.get('q')?.trim() || '';
      const roleFilter = searchParams.get('role') || 'all';
      const statusFilter = searchParams.get('status') || 'all';

      let sql = `
        SELECT 
          u.id, u.name, u.email, u.phone, u.role, u.city, u.vendorId, u.vendorStatus, u.status, u.createdAt,
          (SELECT COUNT(*) FROM bookings WHERE customerId = u.id) as bookingCount,
          (SELECT COUNT(*) FROM purchases WHERE customerId = u.id) as purchaseCount,
          (SELECT COUNT(*) FROM rentals WHERE customerId = u.id) as rentalCount,
          (COALESCE((SELECT SUM(totalAmount) FROM bookings WHERE customerId = u.id AND status IN ('confirmed', 'completed')), 0) +
           COALESCE((SELECT SUM(totalPrice) FROM purchases WHERE customerId = u.id), 0) +
           COALESCE((SELECT SUM(totalAmount) FROM rentals WHERE customerId = u.id), 0)) as totalSpend
        FROM users u
        WHERE 1=1
      `;
      const params: any[] = [];

      if (q) {
        sql += ` AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)`;
        const p = `%${q}%`;
        params.push(p, p, p);
      }
      if (roleFilter !== 'all') {
        sql += ` AND u.role = ?`;
        params.push(roleFilter);
      }
      if (statusFilter !== 'all') {
        sql += ` AND u.status = ?`;
        params.push(statusFilter);
      }

      sql += ` ORDER BY u.createdAt DESC`;

      const users = db.prepare(sql).all(...params);
      return NextResponse.json({ success: true, users });
    }

    // ──────────────────────────────────────────────
    // 3. VENDORS DIRECTORY
    // ──────────────────────────────────────────────
    if (view === 'vendors') {
      const q = searchParams.get('q')?.trim() || '';
      const statusFilter = searchParams.get('status') || 'all';
      const cityFilter = searchParams.get('city') || 'all';
      const categoryFilter = searchParams.get('category') || 'all';

      let sql = `
        SELECT 
          v.*,
          (SELECT COUNT(*) FROM listings WHERE vendorId = v.id AND status = 'published') as activeListingCount,
          (SELECT COUNT(*) FROM bookings WHERE vendorId = v.id) as bookingCount,
          (SELECT COUNT(*) FROM purchases WHERE vendorId = v.id) as orderCount,
          (COALESCE((SELECT SUM(totalAmount) FROM bookings WHERE vendorId = v.id AND status IN ('confirmed', 'completed')), 0) +
           COALESCE((SELECT SUM(totalPrice) FROM purchases WHERE vendorId = v.id), 0) +
           COALESCE((SELECT SUM(totalAmount) FROM rentals WHERE vendorId = v.id), 0)) as grossSales
        FROM vendors v
        WHERE 1=1
      `;
      const params: any[] = [];

      if (q) {
        sql += ` AND (v.businessName LIKE ? OR v.phone LIKE ? OR v.area LIKE ?)`;
        const p = `%${q}%`;
        params.push(p, p, p);
      }
      if (statusFilter === 'verified') {
        sql += ` AND v.verified = 1`;
      } else if (statusFilter === 'pending') {
        sql += ` AND v.verified = 0`;
      }
      if (cityFilter !== 'all') {
        sql += ` AND v.city = ?`;
        params.push(cityFilter);
      }
      if (categoryFilter !== 'all') {
        sql += ` AND v.category = ?`;
        params.push(categoryFilter);
      }

      sql += ` ORDER BY v.createdAt DESC`;
      const vendors = db.prepare(sql).all(...params);
      return NextResponse.json({ success: true, vendors });
    }

    // ──────────────────────────────────────────────
    // 4. MARKETPLACE LISTINGS
    // ──────────────────────────────────────────────
    if (view === 'listings') {
      const q = searchParams.get('q')?.trim() || '';
      const categoryFilter = searchParams.get('category') || 'all';
      const cityFilter = searchParams.get('city') || 'all';
      const statusFilter = searchParams.get('status') || 'all';

      let sql = `SELECT * FROM listings WHERE 1=1`;
      const params: any[] = [];

      if (q) {
        sql += ` AND (title LIKE ? OR vendorName LIKE ? OR area LIKE ?)`;
        const p = `%${q}%`;
        params.push(p, p, p);
      }
      if (categoryFilter !== 'all') {
        sql += ` AND category = ?`;
        params.push(categoryFilter);
      }
      if (cityFilter !== 'all') {
        sql += ` AND city = ?`;
        params.push(cityFilter);
      }
      if (statusFilter !== 'all') {
        sql += ` AND status = ?`;
        params.push(statusFilter);
      }

      sql += ` ORDER BY createdAt DESC`;
      const rawListings = db.prepare(sql).all(...params);

      // Parse JSON fields
      const listings = rawListings.map((l: any) => ({
        ...l,
        images: l.images ? JSON.parse(l.images) : [],
        features: l.features ? JSON.parse(l.features) : [],
        tags: l.tags ? JSON.parse(l.tags) : [],
        eventCategories: l.eventCategories ? JSON.parse(l.eventCategories) : [],
      }));

      return NextResponse.json({ success: true, listings });
    }

    // ──────────────────────────────────────────────
    // 5. BOOKINGS
    // ──────────────────────────────────────────────
    if (view === 'bookings') {
      const bookings = db.prepare('SELECT * FROM bookings ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, bookings });
    }

    // ──────────────────────────────────────────────
    // 6. PURCHASES (ORDERS) & RENTALS
    // ──────────────────────────────────────────────
    if (view === 'purchases' || view === 'orders') {
      const purchases = db.prepare('SELECT * FROM purchases ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, purchases });
    }

    if (view === 'rentals') {
      const rentals = db.prepare('SELECT * FROM rentals ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, rentals });
    }

    // ──────────────────────────────────────────────
    // 7. INVOICES & PAYMENTS
    // ──────────────────────────────────────────────
    if (view === 'invoices') {
      const rawInvoices = db.prepare('SELECT * FROM invoices ORDER BY createdAt DESC').all();
      const invoices = rawInvoices.map((inv: any) => ({
        ...inv,
        items: inv.itemsJson ? JSON.parse(inv.itemsJson) : [],
      }));
      return NextResponse.json({ success: true, invoices });
    }

    if (view === 'payments') {
      const payments = db.prepare('SELECT * FROM payments ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, payments });
    }

    // ──────────────────────────────────────────────
    // 8. SUPPORT & INQUIRIES
    // ──────────────────────────────────────────────
    if (view === 'support') {
      const inquiries = db.prepare('SELECT * FROM support_inquiries ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, inquiries });
    }

    // ──────────────────────────────────────────────
    // 9. AUDIT LOGS
    // ──────────────────────────────────────────────
    if (view === 'audit_logs') {
      const logs = db.prepare('SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 200').all();
      return NextResponse.json({ success: true, logs });
    }

    // ──────────────────────────────────────────────
    // 10. CONTENT SETTINGS
    // ──────────────────────────────────────────────
    if (view === 'content') {
      const settings = db.prepare('SELECT * FROM content_settings').all();
      const settingsMap: Record<string, string> = {};
      for (const s of settings as any[]) {
        settingsMap[s.key] = s.value;
      }
      return NextResponse.json({ success: true, settings: settingsMap });
    }

    // ──────────────────────────────────────────────
    // 11. ADMIN TEAM & ROLES
    // ──────────────────────────────────────────────
    if (view === 'team') {
      const adminUsers = db.prepare(`
        SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.createdAt,
               p.roleName, p.permissions
        FROM users u
        LEFT JOIN admin_permissions p ON u.id = p.userId
        WHERE u.role IN ('admin', 'super_admin')
        ORDER BY u.role DESC, u.createdAt ASC
      `).all() as any[];

      const team = adminUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        roleName: u.roleName || (u.role === 'super_admin' ? 'Super Administrator' : 'Administrator'),
        permissions: u.permissions ? JSON.parse(u.permissions) : ['all'],
        status: u.status || 'active',
        createdAt: u.createdAt,
      }));

      return NextResponse.json({ success: true, team });
    }

    // ──────────────────────────────────────────────
    // 12. REVIEWS & RATINGS MODERATION
    // ──────────────────────────────────────────────
    if (view === 'reviews') {
      const reviews = db.prepare('SELECT * FROM reviews ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, reviews });
    }

    // ──────────────────────────────────────────────
    // 13. REFUNDS & DISPUTES
    // ──────────────────────────────────────────────
    if (view === 'refunds') {
      const refunds = db.prepare('SELECT * FROM refunds ORDER BY createdAt DESC').all();
      return NextResponse.json({ success: true, refunds });
    }

    return NextResponse.json({ success: false, error: 'Unknown view' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['admin', 'super_admin']);
    if ('error' in auth) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }
    const adminUser = auth.user;

    const body = await req.json();
    const { action } = body;

    const actionPermissions: Record<string, string> = {
      verify_vendor: 'manage_vendors',
      suspend_user: 'manage_users',
      update_user: 'manage_users',
      create_user: 'manage_users',
      create_listing: 'manage_listings',
      update_listing: 'manage_listings',
      archive_listing: 'manage_listings',
      update_booking: 'manage_bookings',
      update_order: 'manage_orders',
      update_rental: 'manage_rentals',
      verify_payment: 'manage_finances',
      update_refund: 'manage_finances',
      update_support_ticket: 'manage_support',
      moderate_review: 'manage_listings',
      update_content: 'manage_content',
      save_admin_team_member: 'manage_team',
    };

    if (action && actionPermissions[action] && !hasAdminPermission(adminUser, actionPermissions[action])) {
      return NextResponse.json({
        success: false,
        error: `Access Denied: Your administrative role does not have permission to execute '${action}'.`,
      }, { status: 403 });
    }

    const logAudit = (actionName: string, targetType: string, targetId: string, details: string) => {
      try {
        db.prepare(`
          INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, '127.0.0.1', ?)
        `).run(`log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, adminUser.id, adminUser.name, actionName, targetType, targetId, details, new Date().toISOString());
      } catch (e) {
        console.error('Audit log write error:', e);
      }
    };

    // 1. VENDOR VERIFICATION & STATUS
    if (action === 'verify_vendor') {
      const { vendorId, verified = 1 } = body;
      db.prepare('UPDATE vendors SET verified = ? WHERE id = ?').run(verified ? 1 : 0, vendorId);
      db.prepare('UPDATE users SET vendorStatus = ? WHERE vendorId = ?').run(verified ? 'approved' : 'rejected', vendorId);
      logAudit('VENDOR_VERIFICATION', 'vendor', vendorId, `Verification status set to: ${verified ? 'Verified' : 'Unverified'}`);
      return NextResponse.json({ success: true, message: `Vendor verification updated to ${verified ? 'Verified' : 'Unverified'}` });
    }

    // 2. USER SUSPENSION / REACTIVATION
    if (action === 'suspend_user') {
      const { targetUserId, status } = body;
      if (!['active', 'suspended'].includes(status)) {
        return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400 });
      }
      db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, targetUserId);
      logAudit('USER_STATUS_CHANGE', 'user', targetUserId, `Account status set to ${status}`);
      return NextResponse.json({ success: true, message: `User account set to ${status}` });
    }

    // 3. USER PROFILE UPDATE
    if (action === 'update_user') {
      const { targetUserId, name, phone, city, role } = body;
      const updates: string[] = [];
      const params: any[] = [];

      if (name) { updates.push('name = ?'); params.push(name); }
      if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }
      if (city) { updates.push('city = ?'); params.push(city); }
      if (role && adminUser.role === 'super_admin' && ['customer', 'vendor', 'admin', 'super_admin'].includes(role)) {
        updates.push('role = ?'); params.push(role);
      }

      if (updates.length > 0) {
        params.push(targetUserId);
        db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        logAudit('USER_UPDATE', 'user', targetUserId, `Updated user details: ${updates.join(', ')}`);
      }
      return NextResponse.json({ success: true, message: 'User updated successfully' });
    }

    // 4. CREATE USER
    if (action === 'create_user') {
      const { name, email, phone, role = 'customer', city = 'Karachi', password } = body;
      if (!name || !email || !password) {
        return NextResponse.json({ success: false, error: 'Name, email, and password required' }, { status: 400 });
      }
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return NextResponse.json({ success: false, error: 'A user with this email already exists' }, { status: 409 });
      }

      const id = `usr-${Date.now().toString(36)}`;
      const pwdHash = hashPassword(password);
      db.prepare(`
        INSERT INTO users (id, name, email, phone, role, city, passwordHash, vendorStatus, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'none', 'active', ?)
      `).run(id, name, email, phone || null, role, city, pwdHash, new Date().toISOString());

      logAudit('CREATE_USER', 'user', id, `Created new ${role} user: ${name} (${email})`);
      return NextResponse.json({ success: true, message: 'User created successfully', userId: id });
    }

    // 5. LISTING CRUD: CREATE, UPDATE, ARCHIVE
    if (action === 'create_listing') {
      const {
        vendorId,
        vendorName,
        title,
        titleUrdu,
        category,
        eventCategories = ['wedding'],
        city,
        area,
        price,
        priceUnit,
        pricingType = 'book',
        description,
        descriptionUrdu,
        features = [],
        images = [],
        capacity,
        status = 'published',
      } = body;

      const id = `item-${Date.now().toString(36)}`;
      db.prepare(`
        INSERT INTO listings (
          id, vendorId, vendorName, vendorRating, vendorWhatsapp, vendorVerified,
          isDemo, title, titleUrdu, category, eventCategories, city, area,
          price, priceUnit, pricingType, rating, reviewCount, images, description,
          descriptionUrdu, features, capacity, tags, status, createdAt
        ) VALUES (
          ?, ?, ?, 5.0, '+92 312 9998877', 1,
          0, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, 5.0, 0, ?, ?,
          ?, ?, ?, ?, ?, ?
        )
      `).run(
        id, vendorId, vendorName,
        title, titleUrdu || null, category, JSON.stringify(eventCategories), city, area,
        Number(price), priceUnit, pricingType, JSON.stringify(images), description,
        descriptionUrdu || null, JSON.stringify(features), capacity ? Number(capacity) : null,
        JSON.stringify([category, city.toLowerCase()]), status, new Date().toISOString()
      );

      logAudit('CREATE_LISTING', 'listing', id, `Created listing "${title}" for vendor ${vendorName}`);
      return NextResponse.json({ success: true, message: 'Listing created successfully', listingId: id });
    }

    if (action === 'update_listing') {
      const { listingId, updates } = body;
      const allowedFields = [
        'title', 'titleUrdu', 'category', 'city', 'area', 'price',
        'priceUnit', 'pricingType', 'description', 'descriptionUrdu',
        'capacity', 'status', 'isPopular', 'badge'
      ];
      const setClauses: string[] = [];
      const params: any[] = [];

      for (const field of allowedFields) {
        if (updates[field] !== undefined) {
          setClauses.push(`${field} = ?`);
          params.push(updates[field]);
        }
      }

      if (updates.features && Array.isArray(updates.features)) {
        setClauses.push('features = ?');
        params.push(JSON.stringify(updates.features));
      }
      if (updates.images && Array.isArray(updates.images)) {
        setClauses.push('images = ?');
        params.push(JSON.stringify(updates.images));
      }

      if (setClauses.length > 0) {
        params.push(listingId);
        db.prepare(`UPDATE listings SET ${setClauses.join(', ')} WHERE id = ?`).run(...params);
        logAudit('UPDATE_LISTING', 'listing', listingId, `Updated fields: ${setClauses.join(', ')}`);
      }

      return NextResponse.json({ success: true, message: 'Listing updated successfully' });
    }

    if (action === 'archive_listing') {
      const { listingId } = body;
      db.prepare("UPDATE listings SET status = 'archived' WHERE id = ?").run(listingId);
      logAudit('ARCHIVE_LISTING', 'listing', listingId, 'Listing archived from marketplace');
      return NextResponse.json({ success: true, message: 'Listing archived' });
    }

    // 6. BOOKING STATUS & RESOLUTION
    if (action === 'update_booking') {
      const { bookingId, status, notes, quotationAmount } = body;
      const sets: string[] = ['updatedAt = ?'];
      const params: any[] = [new Date().toISOString()];

      if (status) { sets.push('status = ?'); params.push(status); }
      if (notes !== undefined) { sets.push('notes = ?'); params.push(notes); }
      if (quotationAmount !== undefined) { sets.push('quotationAmount = ?'); params.push(Number(quotationAmount)); }

      params.push(bookingId);
      db.prepare(`UPDATE bookings SET ${sets.join(', ')} WHERE id = ?`).run(...params);
      logAudit('UPDATE_BOOKING', 'booking', bookingId, `Updated booking status to: ${status}`);
      return NextResponse.json({ success: true, message: 'Booking updated' });
    }

    // 7. PURCHASE ORDER STATUS (DELIVERY)
    if (action === 'update_order') {
      const { orderId, orderStatus, trackingNumber } = body;
      const sets: string[] = ['updatedAt = ?'];
      const params: any[] = [new Date().toISOString()];

      if (orderStatus) { sets.push('orderStatus = ?'); params.push(orderStatus); }
      if (trackingNumber !== undefined) { sets.push('trackingNumber = ?'); params.push(trackingNumber); }

      params.push(orderId);
      db.prepare(`UPDATE purchases SET ${sets.join(', ')} WHERE id = ?`).run(...params);
      logAudit('UPDATE_ORDER', 'order', orderId, `Order status updated to: ${orderStatus}`);
      return NextResponse.json({ success: true, message: 'Order updated' });
    }

    // 8. RENTAL STATUS (RETURNS & DAMAGE)
    if (action === 'update_rental') {
      const { rentalId, rentalStatus, damageNotes } = body;
      const sets: string[] = ['updatedAt = ?'];
      const params: any[] = [new Date().toISOString()];

      if (rentalStatus) { sets.push('rentalStatus = ?'); params.push(rentalStatus); }
      if (damageNotes !== undefined) { sets.push('damageNotes = ?'); params.push(damageNotes); }

      params.push(rentalId);
      db.prepare(`UPDATE rentals SET ${sets.join(', ')} WHERE id = ?`).run(...params);
      logAudit('UPDATE_RENTAL', 'rental', rentalId, `Rental status updated to: ${rentalStatus}`);
      return NextResponse.json({ success: true, message: 'Rental updated' });
    }

    // 9. VERIFY PAYMENT (UPDATES PAYMENT, INVOICE, BOOKING)
    if (action === 'verify_payment') {
      const { paymentId, status = 'verified', notes } = body;
      
      const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as any;
      if (!payment) {
        return NextResponse.json({ success: false, error: 'Payment record not found' }, { status: 404 });
      }

      const now = new Date().toISOString();
      db.prepare(`
        UPDATE payments 
        SET status = ?, verifiedBy = ?, verifiedAt = ?, notes = ?
        WHERE id = ?
      `).run(status, adminUser.name, now, notes || payment.notes || null, paymentId);

      // If verified, adjust invoice balance and booking paidAmount
      if (status === 'verified') {
        if (payment.invoiceId) {
          const inv = db.prepare('SELECT totalAmount, paidAmount FROM invoices WHERE id = ?').get(payment.invoiceId) as any;
          if (inv) {
            const newPaid = inv.paidAmount + payment.amount;
            const newBalance = Math.max(0, inv.totalAmount - newPaid);
            const invStatus = newBalance <= 0 ? 'paid' : 'partial';
            db.prepare('UPDATE invoices SET paidAmount = ?, balanceDue = ?, paymentStatus = ? WHERE id = ?')
              .run(newPaid, newBalance, invStatus, payment.invoiceId);
          }
        }

        if (payment.orderType === 'booking' && payment.orderId) {
          const b = db.prepare('SELECT totalAmount, paidAmount FROM bookings WHERE id = ?').get(payment.orderId) as any;
          if (b) {
            const newPaid = b.paidAmount + payment.amount;
            const pStatus = newPaid >= b.totalAmount ? 'paid' : 'partial';
            db.prepare("UPDATE bookings SET paidAmount = ?, paymentStatus = ?, status = 'confirmed' WHERE id = ?")
              .run(newPaid, pStatus, payment.orderId);
          }
        }
      }

      logAudit('PAYMENT_VERIFICATION', 'payment', paymentId, `Payment ${payment.transactionReference} marked as: ${status}`);
      return NextResponse.json({ success: true, message: `Payment marked as ${status}` });
    }

    // 10. SUPPORT TICKET MANAGEMENT
    if (action === 'update_support_ticket') {
      const { ticketId, status, assignedAdmin, internalNotes } = body;
      const sets: string[] = [];
      const params: any[] = [];

      if (status) { sets.push('status = ?'); params.push(status); }
      if (assignedAdmin !== undefined) { sets.push('assignedAdmin = ?'); params.push(assignedAdmin); }
      if (internalNotes !== undefined) { sets.push('internalNotes = ?'); params.push(internalNotes); }

      if (sets.length > 0) {
        params.push(ticketId);
        db.prepare(`UPDATE support_inquiries SET ${sets.join(', ')} WHERE id = ?`).run(...params);
        logAudit('SUPPORT_TICKET_UPDATE', 'support', ticketId, `Ticket updated: status=${status}`);
      }
      return NextResponse.json({ success: true, message: 'Ticket updated' });
    }

    // 11. CONTENT MANAGEMENT (CMS)
    if (action === 'update_content') {
      const { settings } = body; // object with key-value pairs
      if (settings && typeof settings === 'object') {
        const now = new Date().toISOString();
        for (const [key, value] of Object.entries(settings)) {
          db.prepare(`
            INSERT INTO content_settings (key, value, updatedAt)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
          `).run(key, String(value), now);
        }
        logAudit('CONTENT_SETTINGS_UPDATE', 'content', 'global', `Updated ${Object.keys(settings).length} content settings`);
      }
      return NextResponse.json({ success: true, message: 'Content settings saved successfully' });
    }

    // 12. ADMIN TEAM MANAGEMENT (SUPER ADMIN ONLY)
    if (action === 'save_admin_team_member') {
      if (adminUser.role !== 'super_admin') {
        return NextResponse.json({ success: false, error: 'Only Super Administrators can manage administrative privileges.' }, { status: 403 });
      }

      const { userId, roleName = 'Administrator', permissions = ['all'], newEmail, newName, newPassword } = body;

      // Creating a new admin user if no userId provided
      if (!userId) {
        if (!newEmail || !newName || !newPassword) {
          return NextResponse.json({ success: false, error: 'Name, email, and password required to create new admin' }, { status: 400 });
        }
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(newEmail);
        if (existing) {
          return NextResponse.json({ success: false, error: 'User with this email already exists' }, { status: 409 });
        }

        const newId = `usr-admin-${Date.now().toString(36)}`;
        const pwdHash = hashPassword(newPassword);
        db.prepare(`
          INSERT INTO users (id, name, email, role, city, passwordHash, status, createdAt)
          VALUES (?, ?, ?, 'admin', 'Islamabad', ?, 'active', ?)
        `).run(newId, newName, newEmail, pwdHash, new Date().toISOString());

        db.prepare(`
          INSERT INTO admin_permissions (userId, roleName, permissions, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?)
        `).run(newId, roleName, JSON.stringify(permissions), new Date().toISOString(), new Date().toISOString());

        logAudit('CREATE_ADMIN_TEAM_MEMBER', 'admin', newId, `Created admin member: ${newName} (${roleName})`);
        return NextResponse.json({ success: true, message: 'Administrator created successfully', userId: newId });
      } else {
        // Updating existing admin permissions
        db.prepare(`
          INSERT INTO admin_permissions (userId, roleName, permissions, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(userId) DO UPDATE SET roleName = excluded.roleName, permissions = excluded.permissions, updatedAt = excluded.updatedAt
        `).run(userId, roleName, JSON.stringify(permissions), new Date().toISOString(), new Date().toISOString());

        logAudit('UPDATE_ADMIN_PERMISSIONS', 'admin', userId, `Updated permissions for ${roleName}`);
        return NextResponse.json({ success: true, message: 'Permissions updated successfully' });
      }
    }

    // 13. REVIEW MODERATION
    if (action === 'moderate_review') {
      const { reviewId, status } = body;
      if (!['published', 'hidden', 'flagged'].includes(status)) {
        return NextResponse.json({ success: false, error: 'Invalid review status' }, { status: 400 });
      }
      db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(status, reviewId);
      logAudit('MODERATE_REVIEW', 'review', reviewId, `Status set to ${status}`);
      return NextResponse.json({ success: true, message: `Review status updated to ${status}` });
    }

    // 14. REFUND PROCESSING
    if (action === 'update_refund') {
      const { refundId, status, notes } = body;
      if (!['pending', 'approved', 'rejected', 'processed'].includes(status)) {
        return NextResponse.json({ success: false, error: 'Invalid refund status' }, { status: 400 });
      }
      const sets: string[] = ['status = ?', 'updatedAt = ?'];
      const params: any[] = [status, new Date().toISOString()];
      if (notes !== undefined) {
        sets.push('notes = ?');
        params.push(notes);
      }
      params.push(refundId);
      db.prepare(`UPDATE refunds SET ${sets.join(', ')} WHERE id = ?`).run(...params);
      logAudit('PROCESS_REFUND', 'refund', refundId, `Refund status set to ${status}`);
      return NextResponse.json({ success: true, message: `Refund updated to ${status}` });
    }

    return NextResponse.json({ success: false, error: 'Unknown admin action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
