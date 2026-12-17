import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  verifySessionUserOrNull,
  encodeSessionToken,
  revokeSessionToken,
  hashPassword,
  verifyPassword,
  generatePasswordResetToken,
  AuthUser,
} from '@/lib/auth';

// In-memory rate limiting map (IP / Email -> { count, firstAttempt })
const loginAttempts = new Map<string, { count: number; firstAttempt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 5;

  const record = loginAttempts.get(key);
  if (!record) {
    loginAttempts.set(key, { count: 1, firstAttempt: now });
    return true;
  }

  if (now - record.firstAttempt > windowMs) {
    loginAttempts.set(key, { count: 1, firstAttempt: now });
    return true;
  }

  record.count += 1;
  return record.count <= maxAttempts;
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 7, // 7 days
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
};

export async function GET(req: NextRequest) {
  try {
    const user = await verifySessionUserOrNull(req);
    return NextResponse.json({
      success: true,
      authenticated: !!user,
      user: user || null,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action = 'login' } = body;

    // ──────────────────────────────────────────
    // 1. LOGIN
    // ──────────────────────────────────────────
    if (action === 'login') {
      const email = body.email?.trim().toLowerCase();
      const password = body.password;
      const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
      const rateLimitKey = `${clientIp}:${email || 'unknown'}`;

      if (!checkRateLimit(rateLimitKey)) {
        return NextResponse.json(
          { success: false, error: 'Too many failed login attempts. Please wait 15 minutes before trying again.' },
          { status: 429 }
        );
      }

      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: 'Email and password are required' },
          { status: 400 }
        );
      }

      const userRow = db.prepare(`
        SELECT id, name, email, phone, role, city, vendorId, vendorStatus, passwordHash, createdAt
        FROM users WHERE LOWER(email) = ?
      `).get(email) as (AuthUser & { passwordHash?: string }) | undefined;

      if (!userRow) {
        return NextResponse.json(
          { success: false, error: 'Invalid email address or password' },
          { status: 401 }
        );
      }

      // Password verification
      let passwordValid = false;
      if (userRow.passwordHash) {
        passwordValid = verifyPassword(password, userRow.passwordHash);
      }

      if (!passwordValid) {
        return NextResponse.json(
          { success: false, error: 'Invalid email address or password' },
          { status: 401 }
        );
      }

      // Clear rate limit record on successful login
      clearRateLimit(rateLimitKey);

      const authUser: AuthUser = {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        phone: userRow.phone,
        role: userRow.role,
        city: userRow.city,
        vendorId: userRow.vendorId,
        vendorStatus: userRow.vendorStatus || 'none',
        createdAt: userRow.createdAt,
      };

      const token = encodeSessionToken(authUser);
      const res = NextResponse.json({
        success: true,
        message: 'Login successful',
        user: authUser,
        token,
      });
      res.cookies.set('mehfilo_session', token, COOKIE_OPTIONS);
      return res;
    }

    // ──────────────────────────────────────────
    // 2. SIGNUP / REGISTER
    // ──────────────────────────────────────────
    if (action === 'register') {
      const name = body.name?.trim();
      const email = body.email?.trim().toLowerCase();
      const phone = body.phone?.trim();
      const password = body.password;
      const confirmPassword = body.confirmPassword;
      const city = body.city?.trim() || 'Karachi';

      if (!name || name.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Full Name must be at least 2 characters long' },
          { status: 400 }
        );
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid email address' },
          { status: 400 }
        );
      }

      // Pakistani phone validation (e.g., 03001234567, +923001234567, or 03xx-xxxxxxx)
      if (!phone || !/^((\+92)|(0092)|(0))?3[0-9]{2}[-\s]?[0-9]{7}$/.test(phone.replace(/\s+/g, ''))) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid Pakistani mobile number (e.g. 0300 1234567)' },
          { status: 400 }
        );
      }

      if (!password || password.length < 6) {
        return NextResponse.json(
          { success: false, error: 'Password must be at least 6 characters long' },
          { status: 400 }
        );
      }

      if (password !== confirmPassword) {
        return NextResponse.json(
          { success: false, error: 'Passwords do not match' },
          { status: 400 }
        );
      }

      // Check existing email
      const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
      if (existing) {
        return NextResponse.json(
          { success: false, error: 'An account with this email address already exists. Please log in.' },
          { status: 400 }
        );
      }

      const passwordHash = hashPassword(password);
      const newUserId = `usr-${Date.now().toString().slice(-6)}`;
      const createdAt = new Date().toISOString().split('T')[0];

      db.prepare(`
        INSERT INTO users (id, name, email, phone, role, city, vendorId, passwordHash, vendorStatus, createdAt)
        VALUES (?, ?, ?, ?, 'customer', ?, null, ?, 'none', ?)
      `).run(
        newUserId,
        name,
        email,
        phone,
        city,
        passwordHash,
        createdAt
      );

      // Audit log
      try {
        db.prepare(`
          INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
          VALUES (?, ?, ?, 'USER_SIGNUP', 'user', ?, 'New customer account created', '127.0.0.1', ?)
        `).run(`log-${Date.now()}`, newUserId, name, newUserId, new Date().toISOString());
      } catch {}

      const createdUser: AuthUser = {
        id: newUserId,
        name,
        email,
        phone,
        role: 'customer',
        city,
        vendorId: null,
        vendorStatus: 'none',
        createdAt,
      };

      const token = encodeSessionToken(createdUser);
      const res = NextResponse.json({
        success: true,
        message: 'Account registered successfully',
        user: createdUser,
        token,
      });
      res.cookies.set('mehfilo_session', token, COOKIE_OPTIONS);
      return res;
    }

    // ──────────────────────────────────────────
    // 3. LOGOUT
    // ──────────────────────────────────────────
    if (action === 'logout') {
      const token = req.cookies.get('mehfilo_session')?.value;
      if (token) {
        revokeSessionToken(token);
      }
      const res = NextResponse.json({ success: true, message: 'Logged out successfully' });
      res.cookies.delete('mehfilo_session');
      res.cookies.set('mehfilo_session', '', {
        ...COOKIE_OPTIONS,
        maxAge: 0,
        expires: new Date(0),
      });
      return res;
    }

    // ──────────────────────────────────────────
    // 4. FORGOT PASSWORD
    // ──────────────────────────────────────────
    if (action === 'forgot_password') {
      const email = body.email?.trim().toLowerCase();
      if (!email) {
        return NextResponse.json({ success: false, error: 'Email address is required' }, { status: 400 });
      }

      const user = db.prepare('SELECT id, name FROM users WHERE LOWER(email) = ?').get(email) as { id: string; name: string } | undefined;
      
      // Even if user does not exist, return generic message for security, but in dev return reset token for testing
      if (!user) {
        return NextResponse.json({
          success: true,
          message: 'If an account exists with this email, password reset instructions have been dispatched.',
        });
      }

      const { token, expiry } = generatePasswordResetToken();
      db.prepare('UPDATE users SET resetToken = ?, resetTokenExpiry = ? WHERE id = ?').run(token, expiry, user.id);

      return NextResponse.json({
        success: true,
        message: 'Password reset link generated successfully.',
        resetToken: token, // Provided for direct verification in local/dev
        resetUrl: `/reset-password?token=${token}`,
      });
    }

    // ──────────────────────────────────────────
    // 5. RESET PASSWORD
    // ──────────────────────────────────────────
    if (action === 'reset_password') {
      const token = body.token?.trim();
      const newPassword = body.newPassword;
      const confirmPassword = body.confirmPassword;

      if (!token) {
        return NextResponse.json({ success: false, error: 'Invalid or missing reset token' }, { status: 400 });
      }

      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json({ success: false, error: 'New password must be at least 6 characters long' }, { status: 400 });
      }

      if (newPassword !== confirmPassword) {
        return NextResponse.json({ success: false, error: 'Passwords do not match' }, { status: 400 });
      }

      const user = db.prepare(`
        SELECT id, name, email, resetTokenExpiry FROM users WHERE resetToken = ?
      `).get(token) as { id: string; name: string; email: string; resetTokenExpiry?: string } | undefined;

      if (!user) {
        return NextResponse.json({ success: false, error: 'Invalid or already used password reset link' }, { status: 400 });
      }

      if (user.resetTokenExpiry && new Date(user.resetTokenExpiry).getTime() < Date.now()) {
        return NextResponse.json({ success: false, error: 'This password reset link has expired. Please request a new one.' }, { status: 400 });
      }

      const newHash = hashPassword(newPassword);
      db.prepare(`
        UPDATE users SET passwordHash = ?, resetToken = null, resetTokenExpiry = null WHERE id = ?
      `).run(newHash, user.id);

      return NextResponse.json({
        success: true,
        message: 'Your password has been successfully reset. You may now log in.',
      });
    }

    // ──────────────────────────────────────────
    // 6. UPDATE PROFILE / SETTINGS
    // ──────────────────────────────────────────
    if (action === 'update_profile') {
      const user = await verifySessionUserOrNull(req);
      if (!user) {
        return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
      }

      const name = body.name?.trim() || user.name;
      const phone = body.phone?.trim() || user.phone;
      const city = body.city?.trim() || user.city;

      // Optional password change
      if (body.newPassword) {
        if (!body.currentPassword) {
          return NextResponse.json({ success: false, error: 'Current password is required to change password' }, { status: 400 });
        }
        const userRow = db.prepare('SELECT passwordHash FROM users WHERE id = ?').get(user.id) as { passwordHash?: string } | undefined;
        if (!userRow?.passwordHash || !verifyPassword(body.currentPassword, userRow.passwordHash)) {
          return NextResponse.json({ success: false, error: 'Current password is incorrect' }, { status: 400 });
        }
        if (body.newPassword.length < 6) {
          return NextResponse.json({ success: false, error: 'New password must be at least 6 characters long' }, { status: 400 });
        }
        const newHash = hashPassword(body.newPassword);
        db.prepare('UPDATE users SET passwordHash = ? WHERE id = ?').run(newHash, user.id);
      }

      db.prepare(`
        UPDATE users SET name = ?, phone = ?, city = ? WHERE id = ?
      `).run(name, phone, city, user.id);

      const updatedUser: AuthUser = {
        ...user,
        name,
        phone,
        city,
      };

      const token = encodeSessionToken(updatedUser);
      const res = NextResponse.json({ success: true, message: 'Profile updated successfully', user: updatedUser });
      res.cookies.set('mehfilo_session', token, COOKIE_OPTIONS);
      return res;
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
