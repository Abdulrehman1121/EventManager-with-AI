import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Static guardrails only: HTTP behavior still requires runtime integration tests.
test('rental creation does not mark payment paid', () => {
 const source = readFileSync('src/app/api/orders/route.ts','utf8');
 assert.match(source, /createCommerceOrder\(/);
 const engine=readFileSync('src/lib/commerce.ts','utf8');
 assert.match(engine, /'pending','unpaid'/);
 assert.doesNotMatch(source, /'confirmed', 'paid'/);
});
test('booking generic payment mutation is denied', () => {
 const source = readFileSync('src/app/api/bookings/[id]/route.ts','utf8');
 assert.match(source, /Payment changes require independent reconciliation/);
 assert.doesNotMatch(source, /safePaid = Math.min/);
});
