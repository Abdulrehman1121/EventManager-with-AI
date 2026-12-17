# Mehfilo V15.2 — Engineering handoff (NO-GO)

This source is a substantial follow-on from V15.1, **not a completed production marketplace**.

## Implemented and exercised using isolated SQLite databases

- `src/lib/commerce.ts`: source-of-truth listing pricing, seller and publication validation, supplier-confirmed stock, atomic checkout and invoice snapshot, idempotency, rental overlapping reservation detection, controlled order transitions and purchase stock returns.
- `src/lib/booking-commerce.ts`: validated inquiries for approved book/quote listings, single-use idempotency keys, seller quotation, customer acceptance, transactional unpaid invoice, protected state transitions and audit entries.
- `src/lib/reconciliation.ts`: finance audit evidence, single-use approval/rejection/refund transitions, atomic verified amount reconciliation, append-only financial ledger, invoice balances and actor audit log.
- `src/lib/publication.ts`: truthful vendor-submitted pending listings, 21-category taxonomy validation, verified vendor checks, documented image rights, staff-reviewed publication and audit history.
- `src/lib/request-security.ts`: configured same-origin validation for mutating API routes; secure production-origin configuration is required.
- Deleted the embedded AI provider API credential fallback from two server routes and removed its example from documentation. Any previously exposed key **must be revoked/rotated by its owner**.
- Added migration, local runtime regression tests, CI configuration, environment template and export sanitization rules.

## Actual verification

- `npm test`: **99 passing tests / zero failures**, isolated temporary databases per test file.
- Direct SQLite service tests cover purchase price authority and retry, rental overlap, supplier authorization, publication, booking invoice and finance reconciliation.
- `npm ci`: **FAILED** — unavailable npm registry/network and incomplete local cache; an attempted clean online install ended with an npm exit-handler failure.
- `tsc --noEmit`: **NOT CERTIFIED** — dependencies unavailable following attempted clean installation.
- `npm run build`: **FAILED** — `next` binary unavailable after failed installation.
- Playwright, full authenticated route E2E and staging deployment: **NOT EXECUTED**.
- GitHub remote sync: **unverified/blocked if transport cannot resolve github.com**; see local git remote status.

## Important incompleteness

- Frontend UI has not been fully reconciled against the newly strict backend contracts, and full buyer, vendor and admin browser journeys have not been executed.
- Seller quotations need capacity and event-time conflict checks. Refund and settlement policy must be operationally approved; staff-entered evidence references alone cannot establish bank transfer receipt without independent bank review.
- The acquisition crawler network transport remains intentionally disabled pending safe transport implementation and source permissions. No live Karachi supplier inventory has been acquired or verified. Existing public editorial image reuse rights are unverified and files are excluded from Git.
- Production auth/reset/rate-limit coverage, vendor approval, all 21 category UI routes, background jobs, and hosting have not been validated end-to-end.

**Release status: NO-GO.** No claim is made that this package can safely accept customer payments or run in production.

## Subsequent security and admin corrections

- Password resets no longer disclose tokens outside isolated tests; stored reset token digests are SHA-256 hashes. Password-change and password-reset flows invalidate previously minted sessions via per-user session epochs.
- Login and registration responses no longer return raw signed session tokens (sessions remain in HttpOnly cookies), account-registration passwords require at least twelve characters, and administrator account creation requires explicit Super Admin authority.
- Admin transaction updates use the same state machines as public APIs. Editing previously published listings requires pause and re-review, and vendor verification requires a documented review note.
- Vendor-owned stock can be inspected and updated at `/api/vendor/inventory`, with concurrent rental capacity protection and audit logging.
- `npm test` and diagnostic TypeScript checks must be rerun after these changes; the network-dependent clean build gate remains blocked until a working npm registry is available.
