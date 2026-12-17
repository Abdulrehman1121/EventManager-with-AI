import crypto from 'node:crypto';
const email = process.env.MEHFILO_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.MEHFILO_ADMIN_PASSWORD;
const mode = process.argv[2];
if (!['create','rotate'].includes(mode) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 20 || new Set(password).size < 12) throw new Error('Explicit create/rotate, valid email and strong protected password required');
if (process.env.SEED_FIXTURES === 'true') throw new Error('Disable fixtures');
const { authSecret, hashPassword } = await import('../src/lib/auth.ts');
authSecret();
const { db } = await import('../src/lib/db.ts');
const now = new Date().toISOString();
db.exec('BEGIN IMMEDIATE');
try {
  const existing = db.prepare('SELECT id, role FROM users WHERE lower(email) = ?').get(email);
  let id;
  if (mode === 'create') {
    if (existing || db.prepare("SELECT 1 FROM users WHERE role = 'super_admin'").get()) throw new Error('Existing account or super administrator; no automatic promotion');
    id = crypto.randomUUID();
    db.prepare("INSERT INTO users (id,name,email,role,city,passwordHash,status,createdAt) VALUES (?,?,?,'super_admin','Karachi',?,'active',?)").run(id,'Platform Administrator',email,hashPassword(password),now);
    db.prepare('INSERT INTO admin_permissions (userId,roleName,permissions,createdAt,updatedAt) VALUES (?,?,?,?,?)').run(id,'Super Administrator','["all"]',now,now);
  } else {
    if (!existing || existing.role !== 'super_admin') throw new Error('Existing super administrator required');
    id = existing.id;
    db.prepare('UPDATE users SET passwordHash = ?, resetToken = NULL, resetTokenExpiry = NULL WHERE id = ?').run(hashPassword(password),id);
  }
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,createdAt) VALUES (?,?,?,?,?,?,?,?)').run(crypto.randomUUID(),id,'Local administrative operator',mode === 'create' ? 'ADMIN_BOOTSTRAP' : 'ADMIN_PASSWORD_ROTATION','user',id,'Explicit offline administrative command',now);
  db.exec('COMMIT');
  console.log('Administrative operation completed. Rotate AUTH_SECRET to revoke previously signed sessions.');
} catch (e) { db.exec('ROLLBACK'); throw e; }
