# Mehfilo V14 — emergency containment delivery

**NO-GO for production. Partial implementation, not a completed marketplace recovery.** Existing architecture preserved. No supplier data was invented or published. This package deliberately disables unsafe operations instead of asserting they are functional. Changes to HTTP routes are not browser-tested or build-verified.

## Defects, root causes and changes

| Area | Observed root cause | Actual change | Status |
|---|---|---|---|
| Auth | Hardcoded HMAC fallback; optional expiry; permissive role handling | Configured secret required for signing; prestart check; exact token segments, mandatory expiry, suspended/changed role rejection | PARTIALLY IMPLEMENTED |
| Admin | Startup recreated/reset known admin; email-based promotion; missing/invalid permissions granted access | Fixture seed limited to explicitly configured test DB and NODE_ENV=test; no normal runtime credential reset; offline create/rotate script, explicit permission rows, audit entry; deny missing/malformed permission records | PARTIALLY IMPLEMENTED |
| Admin APIs | Several routes checked role only | Scope checks added on acquisition, transactions, invoices, listings, user/vendor details and search (all permission) | IMPLEMENTED BUT NOT VERIFIED |
| Payments | ID queries lacked ownership; client autoVerify; alternate admin and booking mutations | Payment read owner predicates, finance scope, required transaction reference, finite positive amount, pending-only proof; disabled verification on both payment and admin API and direct booking payment edits | PARTIALLY IMPLEMENTED |
| Acquisition | Homepage metadata became synthetic catalog, contacts and images; unsafe direct feed fetch; DNS bypass | No homepage-derived product, feed uses guarded transport, DNS failure denied, explicit host allowlist, all resolved addresses checked conservatively; network and refresh disabled pending pinned transport | PARTIALLY IMPLEMENTED |
| Publication | Auto-created verified vendor, fake ratings/discounts/images; listing create defaults | Imported publication disabled; normal and admin listing creation disabled; admin publishing status blocked in inspected paths; public listings filtered by verified vendor and non-demo/published state | PARTIALLY IMPLEMENTED |
| Vendor registration | Self-verification and fake rating, bank, response information | New registration is pending, unverified, no rating; no role promotion; only customer without vendor application | IMPLEMENTED BUT NOT VERIFIED |
| Existing DB | Uncertain staged records and fixture history | WAL-safe SQLite backup and non-destructive sidecar classification; no changes to original DB contents | IMPLEMENTED AND VERIFIED (backup integrity and table inventory only) |

Schema defaults for fresh databases were changed for ratings and verification; no existing schema rebuild/migration was performed. Existing records are retained. Backup contains private data: protect it as the original database. Do not serve it publicly.

## Evidence
- `evidence/database-audit.json`: 31 tables, original and copied integrity checks both `ok`, no declared FK violations. Opening the backup and reading all tables verified readability; this is not a full application restore rehearsal. Missing declared relationships still need orphan checks.
- 5 users, 0 vendors, 0 listings, 35 businesses, 35 products, 35 review rows, 27 prices, 35 images; one booking, purchase, rental and invoice each. No payments. Existing staged items are classified conservatively as PROVENANCE_UNCERTAIN in a sidecar; no individual source verification is claimed.
- `evidence/category-coverage.json`: all 21 taxonomy roots, staged counts and zero published for each. Category integration across all flows unverified.
- `evidence/changed-files.json`: exact changed source/script paths and hashes.
- `evidence/npm-test.log`: existing suite raw output; some legacy tests expect unsafe publication, permissive source validation and successful live extraction; shared test DB across subprocesses can cause variable results. Do not treat these as harmless until corrected and rerun in individually isolated DBs.
- `evidence/v14-tests.log`: five focused containment tests passed: secret rejection, missing/malformed permissions, token tampering/revocation, publication gate, network gate. These do not exercise live Next HTTP requests, startup password preservation, payment accuracy, database error injection, browser or full CRUD.
- Type checking exited 2 (missing types); production build exited 127 (Next binary absent). Offline npm install failed due to uncached undici-types; online install did not finish within execution timeout. No successful build, E2E, screenshots, traces, real supplier crawl, source HTTP response, license verification or payment reconciliation is claimed.

## Remaining phase status
| Module | Status |
|---|---|
| Full session lifecycle/CSRF/password reset/rate limit | PARTIALLY IMPLEMENTED |
| Database per-record provenance and orphan audit | PARTIALLY IMPLEMENTED |
| Real acquisition adapters, queue workers, scheduling, retries | NOT IMPLEMENTED |
| Karachi authorized live pilot | BLOCKED BY EXTERNAL DEPENDENCY (permission plus disabled transport) |
| Supplier authorization / transactional publication workflow | NOT IMPLEMENTED |
| Financial append-only ledger, refunds, reconciliation, commission | NOT IMPLEMENTED |
| Admin CRUD, customer/vendor journeys | PARTIALLY IMPLEMENTED (existing functionality not certified; some operations disabled) |
| 21 categories | PARTIALLY IMPLEMENTED (taxonomy verified, flows not) |
| Mehfilo AI planner integration and UI refinements | NOT IMPLEMENTED in this change set |
| Notifications and delivery | NOT IMPLEMENTED in this change set |
| Browser tests, five viewport screenshots, deployment | BLOCKED BY EXTERNAL DEPENDENCY (dependencies; deployment target not supplied) |

## Reproduce / operational guidance
Use Node 22.16.0 (observed), persistent private storage and one application instance pending SQLite concurrency review. Restore by stopping writers, retaining original DB/WAL/SHM, copying verified backup into a fresh separate directory, then running integrity_check and foreign_key_check before pointing MEHFILO_DB_PATH at it. Never replace live DB while processes write. Keep original ZIP private. No `.env.local`, git history, previous audit screenshots, old backup copies or old test database are included in this release; those remain in original input archive. Existing database is included as a consolidated snapshot from WAL-safe backup. Configure a fresh strong AUTH_SECRET via protected environment (not source), revoke existing signed sessions by rotating it. Existing default administrator password is blocked at login; rotate through explicit offline `npm run admin:setup -- rotate` with protected MEHFILO_ADMIN_EMAIL and MEHFILO_ADMIN_PASSWORD, or `create` on a new database without an existing super admin. This script is not tested against actual credentials, and rotation requires AUTH_SECRET rotation to invalidate prior tokens. Never publish original secrets. Run `npm ci`, `npm test`, `npx tsc --noEmit`, `npm run build`, and production browser tests after dependency installation. Do not deploy this partial delivery. Additional security review needed for alternate routes, direct DB access, permissions for all actions, payment ownership and financial consistency, CSRF, session reset/versioning, existing credentials and data. Re-enable disabled features only after independent evidence workflows and tests are implemented. Persistent media, backups, worker hosting, logging and staging/rollback must be configured before launch.

Final legacy run: # tests 83;# pass 76;# fail 7;
