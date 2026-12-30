# DealHub CZ — Admin Security Baseline

Status: implementation baseline / review required  
Scope: existing Express + Prisma + PostgreSQL application. No database migration or production deployment is part of this change.

## Architecture

- Browser admin UI: `/admin`, `admin.html`, `admin.js`, `admin.css`.
- Express server is the sole authority for authentication, authorization, validation and business operations.
- PostgreSQL is accessed through Prisma on the server. No database credentials or service-role key may be shipped to browser assets.
- Admin and customer sessions remain separate session properties. Admin endpoints must never accept a customer session as an administrator.
- Product, inventory, order and customer operations use server-side role checks and database transactions where multiple records change.

## Security baseline added

- Helmet Content Security Policy is enabled with a restrictive same-origin script/connect policy and explicit font/image allowances.
- Session-bound CSRF token endpoint: `GET /api/auth/csrf`. The admin client obtains the token and sends `X-CSRF-Token` for unsafe admin and admin-auth requests.
- CSRF token comparison uses constant-time comparison after checking equal buffer lengths.
- CSRF endpoint responses are marked `Cache-Control: no-store`.
- Admin client requests remain same-origin and use cookie credentials.

## Role model target

| Role | Intended permissions |
| --- | --- |
| OWNER | Full access; owner-only account and security controls |
| ADMIN | Catalog, operations, customer/order management; no owner transfer |
| WAREHOUSE | Stock receipt, transfer, count, write-off with reason; no customer/finance access |
| SALES | Catalog read, customer and inquiry/order processing; no stock mutation |
| FINANCE | Financial reports and payment reconciliation; no catalog or stock mutation |
| CUSTOMER | Own account and own order history only |

Existing endpoints must be audited against this matrix before opening the panel to staff. UI visibility is not an authorization boundary.

## Required next implementation stages

1. Add strict per-action authorization tests and a deny-by-default permission map. Owner-role changes now run at Serializable isolation; serialization conflicts return HTTP 409 for a safe retry. This protects the last-active-owner invariant against concurrent role changes, subject to database integration testing.
2. Add idempotency keys to stock-changing operations and unique/atomic product-code allocation.
3. Add append-only audit browsing and actor/time filters.
4. Implement order status transition rules and audit every transition.
5. Implement staff lifecycle: invite, role change, deactivate, session revocation; owner-only.
6. Implement inventory counts, write-off, returns and pallet breakdown with atomic ledger entries.
7. Add product image storage through a private upload path and validated public asset delivery; do not expose storage service keys.
8. Add backup/restore runbook, RLS review and integration/security tests.

## Database and deployment safety

- Do not reset, truncate, drop or recreate production tables.
- Do not apply a migration until it has been reviewed against the live schema and tested on a disposable database.
- Do not enable blanket RLS policies. Review each table and each access path; Prisma server access and browser access must be deliberately separated.
- Keep secrets only in Render environment variables. Never commit `.env`, tokens, passwords or database URLs.
- This branch is a review candidate only. Do not merge or deploy to production without explicit owner approval.
