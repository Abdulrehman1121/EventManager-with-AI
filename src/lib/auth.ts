import type { NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { db } from './db.ts';

export type UserRole = 'customer' | 'vendor' | 'admin' | 'super_admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  city: string;
  vendorId?: string | null;
  vendorStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  status?: 'active' | 'suspended';
  createdAt?: string;
  permissions?: string[];
}

export const DEFAULT_DEMO_USER: AuthUser = {
  id: 'usr-customer-1',
  name: 'Muhammad Salman Ahmed',
  email: 'customer@mehfilo.pk',
  phone: '+92 300 1234567',
  role: 'customer',
  city: 'Karachi',
  vendorId: null,
  vendorStatus: 'none',
};

// Cryptographic session secret
const AUTH_SECRET = process.env.AUTH_SECRET || 'mehfilo-secure-hmac-sha256-auth-session-key-v8-production';

/**
 * Hashes a plaintext password using memory-hard scrypt with a unique random salt
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

/**
 * Securely verifies a plaintext password against a stored scrypt hash using timing-safe comparison
 */
export function verifyPassword(password: string, combinedHash: string): boolean {
  if (!combinedHash || !combinedHash.includes(':')) return false;
  const [salt, key] = combinedHash.split(':');
  if (!salt || !key) return false;
  try {
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

/**
 * Generates an expiring single-use password reset token (valid for 1 hour)
 */
export function generatePasswordResetToken(): { token: string; expiry: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  return { token, expiry };
}

/**
 * Signs a payload string with HMAC-SHA256
 */
function signPayload(payloadStr: string): string {
  return crypto.createHmac('sha256', AUTH_SECRET).update(payloadStr).digest('base64url');
}

/**
 * Cryptographically verifies and decodes a signed session token.
 * Format: payloadBase64Url.signatureBase64Url
 */
export function verifySessionToken(token: string): { id: string; role: string; email?: string; exp?: number } | null {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();
  if (trimmed.length < 5 || trimmed === 'undefined' || trimmed === 'null') return null;

  // Signed token format: payload.signature
  if (trimmed.includes('.')) {
    const [payloadB64, signature] = trimmed.split('.');
    if (!payloadB64 || !signature) return null;

    const expectedSig = signPayload(payloadB64);
    try {
      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
        return null; // Invalid signature / forged token!
      }
    } catch {
      return null;
    }

    try {
      // Check server-side revocation list
      const tokenHash = crypto.createHash('sha256').update(trimmed).digest('hex');
      const revoked = db.prepare('SELECT 1 FROM revoked_tokens WHERE tokenHash = ?').get(tokenHash);
      if (revoked) {
        return null; // Token has been revoked on server!
      }

      const payloadStr = Buffer.from(payloadB64, 'base64url').toString('utf-8');
      const payload = JSON.parse(payloadStr);

      // Check token expiration (7 days)
      if (payload.exp && Date.now() > payload.exp) {
        return null; // Token expired
      }

      if (payload.id && typeof payload.id === 'string') {
        return payload;
      }
    } catch {
      return null;
    }
  }

  // Strictly require cryptographically signed tokens. No legacy unsigned fallback.
  return null;
}

/**
 * Server-side session revocation: blacklists the token hash so it cannot be used again
 */
export function revokeSessionToken(token: string, userId?: string): void {
  try {
    if (!token) return;
    const trimmed = token.trim();
    const tokenHash = crypto.createHash('sha256').update(trimmed).digest('hex');
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT OR IGNORE INTO revoked_tokens (tokenHash, userId, revokedAt, expiresAt)
      VALUES (?, ?, ?, ?)
    `).run(tokenHash, userId || null, now, expiresAt);
  } catch (err) {
    console.error('Error revoking token:', err);
  }
}

/**
 * Extracts and verifies the current session user from cookies or Authorization header.
 * Returns null if not logged in.
 */
export async function verifySessionUserOrNull(req?: NextRequest): Promise<AuthUser | null> {
  try {
    let sessionToken: string | undefined;

    if (req) {
      sessionToken = req.cookies.get('mehfilo_session')?.value;
      if (!sessionToken) {
        const authHeader = req.headers.get('authorization');
        if (authHeader?.startsWith('Bearer ')) {
          sessionToken = authHeader.substring(7);
        }
      }
    } else {
      try {
        const { cookies } = await import('next/headers');
        const cookieStore = await cookies();
        sessionToken = cookieStore.get('mehfilo_session')?.value;
      } catch {
        // cookies() only available in Next.js server context
      }
    }

    if (sessionToken) {
      const verified = verifySessionToken(sessionToken);
      if (verified?.id) {
        const row = db.prepare(`
          SELECT id, name, email, phone, role, city, vendorId, vendorStatus, status, createdAt 
          FROM users WHERE id = ?
        `).get(verified.id) as AuthUser | undefined;
        if (row) {
          if (row.role === 'admin' || row.role === 'super_admin') {
            const pRow = db.prepare('SELECT permissions FROM admin_permissions WHERE userId = ?').get(row.id) as any;
            row.permissions = pRow?.permissions ? JSON.parse(pRow.permissions) : (row.role === 'super_admin' ? ['all'] : []);
          }
          return row;
        }
      }
    }
  } catch {
    // Session token parse error
  }

  return null;
}

/**
 * Parses user session from cookies or headers.
 * Returns null if the request is unauthenticated.
 */
export async function getSessionUser(req?: NextRequest): Promise<AuthUser | null> {
  return await verifySessionUserOrNull(req);
}

/**
 * Creates a cryptographically signed session token with 7-day expiration
 */
export function encodeSessionToken(user: AuthUser): string {
  const payload = {
    id: user.id,
    role: user.role,
    email: user.email,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

/**
 * Checks if a user has a specific administrative permission
 */
export function hasAdminPermission(user: AuthUser, permission: string): boolean {
  if (user.role === 'super_admin') return true;
  if (user.role !== 'admin') return false;

  try {
    const row = db.prepare('SELECT permissions FROM admin_permissions WHERE userId = ?').get(user.id) as { permissions?: string } | undefined;
    if (!row || !row.permissions) return true; // Default admin access if no explicit restrictions
    const perms: string[] = JSON.parse(row.permissions);
    return perms.includes('all') || perms.includes(permission);
  } catch {
    return true;
  }
}

/**
 * Route protection helper for API routes
 */
export async function requireAuth(
  req: NextRequest,
  allowedRoles?: UserRole[]
): Promise<{ user: AuthUser } | { error: string; status: number }> {
  const user = await verifySessionUserOrNull(req);
  if (!user) {
    return { error: 'Authentication required. Please log in.', status: 401 };
  }
  if (user.status === 'suspended') {
    return { error: 'Account suspended. Please contact platform administration.', status: 403 };
  }
  if (allowedRoles && allowedRoles.length > 0) {
    // super_admin is always permitted if admin is allowed or generally
    if (user.role === 'super_admin') {
      return { user };
    }
    const effectiveRoles = allowedRoles.includes('admin')
      ? [...allowedRoles, 'super_admin']
      : allowedRoles;
    if (!effectiveRoles.includes(user.role)) {
      return { error: `Forbidden. Role '${user.role}' is not authorized.`, status: 403 };
    }
  }
  return { user };
}
