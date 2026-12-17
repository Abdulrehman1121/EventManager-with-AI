import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifySessionUserOrNull } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, inquiryType = 'customer_support', subject, message } = body;

    // Validation
    if (!name || name.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: 'Please enter your full name (minimum 2 characters)' },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    const cleanPhone = (phone || '').replace(/\s+/g, '');
    if (!cleanPhone || !/^((\+92)|(0092)|(0))?3[0-9]{2}[-\s]?[0-9]{7}$/.test(cleanPhone)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid Pakistani mobile number (e.g., 0300 1234567)' },
        { status: 400 }
      );
    }

    if (!subject || subject.trim().length < 3) {
      return NextResponse.json(
        { success: false, error: 'Subject must be at least 3 characters' },
        { status: 400 }
      );
    }

    if (!message || message.trim().length < 10) {
      return NextResponse.json(
        { success: false, error: 'Message must be at least 10 characters long' },
        { status: 400 }
      );
    }

    const id = `inq-${Date.now()}`;
    const referenceNumber = `MEH-INQ-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO support_inquiries (id, name, email, phone, inquiryType, subject, message, status, referenceNumber, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
    `).run(
      id,
      name.trim(),
      email.trim().toLowerCase(),
      cleanPhone,
      inquiryType,
      subject.trim(),
      message.trim(),
      referenceNumber,
      createdAt
    );

    return NextResponse.json({
      success: true,
      message: 'Your inquiry has been submitted successfully.',
      referenceNumber,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await verifySessionUserOrNull(req);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const inquiries = db.prepare('SELECT * FROM support_inquiries ORDER BY createdAt DESC').all();
    return NextResponse.json({ success: true, inquiries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
