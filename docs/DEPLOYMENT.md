# DealHub CZ — deployment and first admin setup

## Scope and caution

The storefront prototype and the new Node.js API are separate from the existing static Render site. Review the Render Blueprint and current plan prices before syncing it: the blueprint provisions a web service and a PostgreSQL database and may create billable resources. Do not remove the existing live service until the new one has passed review.

## Required environment

- `DATABASE_URL`: Render PostgreSQL internal connection string (or local PostgreSQL URL).
- `SESSION_SECRET`: long random secret, at least 32 characters. Render can generate this.
- `ADMIN_EMAIL`: initial owner email.
- `ADMIN_PASSWORD`: unique password of at least 14 characters. Set as a secret; never commit it.
- `ADMIN_NAME`: displayed owner name.
- `NODE_ENV=production`
- `PGSSLMODE=require` when the database provider requires TLS.

## First deployment

1. Review `render.yaml` and the current costs / resource plans in Render.
2. Sync the Blueprint only after approving the resources it will create.
3. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` in the new web service's environment.
4. The build runs `prisma generate` and `prisma migrate deploy`.
5. In the Render service Shell, run `npm run db:seed` once to create the owner and the two warehouse records.
6. Open `/api/health`; expect `{"ok":true,"database":"connected"}`.
7. Open `/admin` and sign in with the owner credentials.
8. Test product creation, stock receipt and a transfer between the pallet and retail warehouses before loading real stock.

## Local development

1. Copy `.env.example` to `.env` and set a local PostgreSQL URL and unique owner credentials.
2. Run `npm install`.
3. Run `npx prisma generate` and `npx prisma migrate deploy`.
4. Run `npm run db:seed`.
5. Run `npm start`; storefront is at `/`, admin at `/admin`.

## Important limitations in this release

- Admin login, product create/edit, initial catalog listing, stock receipt, stock transfer, summary, customer list and order list API are implemented.
- Customer registration, checkout/payment, order creation and lifecycle actions, full finance reporting, B2B price lists, media uploads, pallet dismantling into counted SKU units, stock reservations, returns and granular user management are not implemented yet.
- Do not accept real orders or payments until those workflows, VAT, shipping, consumer terms, privacy notices, backups and production security are completed and tested.
- Stock quantities are tracked independently per warehouse. Transfers are recorded as paired immutable movement rows and update both balances in one database transaction.
