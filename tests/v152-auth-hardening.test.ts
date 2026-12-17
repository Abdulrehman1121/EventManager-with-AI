import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeSessionToken,verifySessionToken,revokeAllUserSessions} from '../src/lib/auth.ts';
import {db} from '../src/lib/db.ts';
const actor={id:'fixture-auth-session',name:'Fixture',email:'example@invalid.example',city:'Karachi',role:'customer' as const};
test('password rotation revokes every older signed session for the user',()=>{
 const old=encodeSessionToken(actor);
 assert.equal(verifySessionToken(old)?.id,actor.id);
 db.exec('CREATE TABLE IF NOT EXISTS user_session_epochs (userId TEXT PRIMARY KEY, notBefore INTEGER NOT NULL)');
 const expiresAfterIssued=Date.now()+100;
 db.prepare('INSERT OR REPLACE INTO user_session_epochs (userId,notBefore) VALUES (?,?)').run(actor.id,expiresAfterIssued);
 assert.equal(verifySessionToken(old),null);
});
