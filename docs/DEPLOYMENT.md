# DealHub CZ — deployment and first admin setup

## Scope and caution

The existing Render service `dealhub-ecosystem` is a static site on branch `main`. Keep it live until the replacement Node.js service has passed its health and functional checks. The new Blueprint creates a separate web service and PostgreSQL database; review current Render pricing before approving it.

## Required environment

- `DATABASE_URL`: Render PostgreSQL internal connection string.
- `SESSION_SECRET`: long random secret; Render generates it from the Blueprint.
- `ADMIN_EMAIL`: initial owner email.
- `ADMIN_PASSWORD`: unique password of at least 14 characters. Set as a secret; never commit it.
- `ADMIN_NAME`: displayed owner name.
- `NODE_ENV=production`
- `PGSSLMODE=require` as configured in the current Blueprint.

## First deployment

1. Add billing information to the Render workspace if Render requires it to provision the selected web-service and PostgreSQL plans.
2. Review the Blueprint plan and current resource prices. It is configured with auto-sync disabled and does not apply changes until explicitly approved.
3. Approve only after checking the exact resources and costs.
4. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` as private environment values.
5. The build runs `prisma generate` and `prisma migrate deploy`.
6. In the Render service Shell, run `npm run db:seed` once to create the owner and the PALLET / RETAIL warehouse records.
7. Open `/api/health`; expect `{"ok":true,"service":"DealHub CZ API","database":"connected"}`.
8. Open `/admin` and sign in with the owner credentials.
9. Create a test product, receive stock, transfer it between warehouses and publish it.
10. Open the public catalogue, submit a quote request and confirm that it appears in Admin → Orders and Customers.

## Local development

1. Copy `.env.example` to `.env` and set a local PostgreSQL URL and unique owner credentials.
2. Run `npm install`.
3. Run `npx prisma generate` and `npx prisma migrate deploy`.
4. Run `npm run db:seed`.
5. Run `npm start`; storefront is at `/`, admin at `/admin`.

## Release boundary

- Implemented: admin login, product create/edit, public active catalogue, search and filters, quote-request capture as draft orders, customer records, stock receipt and stock transfer between two warehouses, summary and audit events.
- Not implemented: online payment, paid checkout, customer self-service accounts, stock reservations, pallet dismantling into counted retail SKUs, returns, full B2B price lists, VAT/shipping calculations, finance reports, media uploads and granular staff management.
- Quote requests are not paid orders or reservations. Confirm availability and terms manually.
- Do not accept real payments until tax, shipping, consumer terms, privacy notices, backups, restore tests and production security checks are complete.
- Stock quantities are tracked independently per warehouse. Transfers are recorded as paired movement rows and update both balances in one database transaction.
