import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/lib/db.ts';
import { authSecret, hasAdminPermission, encodeSessionToken, verifySessionToken, revokeSessionToken, type AuthUser } from '../src/lib/auth.ts';
import { AcquisitionEngine } from '../src/lib/acquisition/engine.ts';
import { safeFetch, validateUrlSafety } from '../src/lib/acquisition/security.ts';
const user: AuthUser = { id: 'v14-no-perms', name: 'Test', email: 'test@example.invalid', city: 'Karachi', role: 'admin' };
test('missing and weak secrets rejected', () => {
  const old = process.env.AUTH_SECRET;
  try { delete process.env.AUTH_SECRET; assert.throws(authSecret); process.env.AUTH_SECRET = 'x'.repeat(64); assert.throws(authSecret); }
  finally { if (old) process.env.AUTH_SECRET = old; }
});
test('permission denial on missing and malformed records for both admin roles', () => {
  for (const role of ['admin','super_admin'] as const) assert.equal(hasAdminPermission({...user, role}, 'manage_finances'), false);
  db.prepare('INSERT INTO admin_permissions (userId,roleName,permissions,createdAt,updatedAt) VALUES (?,?,?,?,?)').run(user.id,'Test','{"all":true}','2026-01-01','2026-01-01');
  try { assert.equal(hasAdminPermission(user,'manage_finances'), false); } finally { db.prepare('DELETE FROM admin_permissions WHERE userId = ?').run(user.id); }
  assert.equal(hasAdminPermission({...user,role:'customer'},'manage_finances'),false);
});
test('tampering and revocation rejected', () => {
  const token = encodeSessionToken(user);
  assert.ok(verifySessionToken(token));
  assert.equal(verifySessionToken(token + '.extra'),null);
  revokeSessionToken(token,user.id);
  assert.equal(verifySessionToken(token),null);
});
test('publication cannot manufacture vendor or listing', () => {
  const count = () => db.prepare('SELECT (SELECT COUNT(*) FROM vendors) v, (SELECT COUNT(*) FROM listings) l').get();
  const before = count(); assert.equal(AcquisitionEngine.publishApprovedProduct('unknown',user.id).success,false); assert.deepEqual(count(),before);
});
test('network transport fails closed', async () => {
  await assert.rejects(safeFetch('https://example.com'),/disabled/);
  assert.equal((await validateUrlSafety('http://127.0.0.1')).safe,false);
});
