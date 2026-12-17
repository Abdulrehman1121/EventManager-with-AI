import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, encodeSessionToken, AuthUser } from '@/lib/auth';

const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 7,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
};

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const body = await req.json();

    const {
      businessName,
      category = 'venue',
      city = 'Karachi',
      areas = 'Main City Area',
      phone,
      whatsapp,
      businessAddress,
      cnicNumber,
      ntnNumber,
      bankTitle,
      bankName,
      iban,
      bio,
    } = body;

    if (!businessName || !phone || !whatsapp) {
      return NextResponse.json(
        { success: false, error: 'Business name, phone number, and WhatsApp number are required' },
        { status: 400 }
      );
    }

    const newVendorId = `v-${Date.now().toString().slice(-5)}`;
    const createdAt = new Date().toISOString().split('T')[0];

    // Insert Vendor Record
    db.prepare(`
      INSERT INTO vendors (
        id, userId, businessName, category, city, area, phone, whatsapp,
        rating, reviewCount, verified, avatar, coverImage, bio, badge, responseRate, joinedYear,
        cnicNumber, ntnNumber, bankTitle, bankName, iban, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, 1, '', '', ?, 'Verified Vendor', '100% within 1 hr', 2026, ?, ?, ?, ?, ?, ?)
    `).run(
      newVendorId,
      user.id,
      businessName,
      category,
      city,
      areas,
      phone,
      whatsapp,
      bio || `Official Mehfilo partner for ${category} services in ${city}.`,
      cnicNumber || '',
      ntnNumber || '',
      bankTitle || businessName,
      bankName || 'Meezan Bank Ltd',
      iban || '',
      createdAt
    );

    // Update User Record to link vendorId and set role & vendorStatus to 'approved'
    db.prepare(`
      UPDATE users 
      SET vendorId = ?, vendorStatus = 'approved', role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'vendor' END 
      WHERE id = ?
    `).run(newVendorId, user.id);

    // Audit log
    try {
      db.prepare(`
        INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
        VALUES (?, ?, ?, 'VENDOR_REGISTRATION', 'vendor', ?, ?, '127.0.0.1', ?)
      `).run(
        `log-${Date.now()}`,
        user.id,
        user.name,
        newVendorId,
        `Vendor registered: ${businessName} (${category}, ${city})`,
        new Date().toISOString()
      );
    } catch {}

    const updatedUser: AuthUser = {
      ...user,
      vendorId: newVendorId,
      vendorStatus: 'approved',
      role: user.role === 'admin' ? 'admin' : 'vendor',
    };

    const token = encodeSessionToken(updatedUser);
    const res = NextResponse.json({
      success: true,
      message: 'Congratulations! Your vendor business has been verified and registered.',
      vendorId: newVendorId,
      user: updatedUser,
    });
    res.cookies.set('mehfilo_session', token, COOKIE_OPTIONS);
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
