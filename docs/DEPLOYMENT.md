# DealHub CZ — free deployment and first admin setup

## Zero-cost starter architecture

- Render Free web service hosts the Node.js / Express storefront and Admin API.
- Supabase Free provides managed PostgreSQL. Connect with its Session Pooler URL (port 5432) so the app can reach it over IPv4; preserve the required SSL configuration.
- GitHub remains the source repository and deployment trigger.
- No Render Postgres instance is provisioned by this Blueprint.

## Free-tier limitations

- Render Free web services sleep after 15 minutes without inbound traffic and can take around a minute to wake up. Their local filesystem is ephemeral and the monthly workspace allowance is 750 free instance hours.
- Supabase Free includes 500 MB database storage. Free projects with low activity can pause after about seven days. Free does not include automatic database backups.
- This is appropriate for a prototype and initial testing, not a production service with uptime guarantees or important business data. Export/back up data independently and upgrade before relying on the service for daily store operations.
- Provider quotas and terms can change; check the current dashboard before launching.

## Required environment values in Render

- `DATABASE_URL`: Supabase Session Pooler connection string. Use the pooler host and port 5432, not the direct IPv6 database endpoint, unless the Render runtime has a supported direct route.
- `SESSION_SECRET`: generate a long random secret (Render can generate it).
- `ADMIN_EMAIL`: initial owner email.
- `ADMIN_PASSWORD`: unique password of at least 14 characters. Enter it as a secret; never commit it.
- `ADMIN_NAME`: displayed owner name.
- `NODE_ENV=production`
- `PGSSLMODE=require`

## First deployment

1. Create a Supabase Free project and wait for its database to become ready.
2. In Supabase, open Connect and copy the Session Pooler connection string (port 5432). Replace its password placeholder locally; never send the database password in chat or commit it to GitHub.
3. Review the Render Blueprint. It should create one Free web service and no Render database.
4. Approve the Blueprint sync only after confirming the plan shows no paid resources.
5. Enter `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` as private service environment variables. Render generates `SESSION_SECRET`.
6. The build runs `prisma generate` and `prisma migrate deploy`.
7. In the Render service Shell, run `npm run db:seed` once to create the owner and PALLET / RETAIL warehouse records. If Shell is unavailable on the chosen Free plan, use a temporary local connection to the same Supabase database and run the seed script from a trusted local environment.
8. Open `/api/health`; expect `{"ok":true,"service":"DealHub CZ API","database":"connected"}`.
9. Open `/admin`, sign in, create a test item, receive stock and transfer it between warehouses.
10. Publish a test item and submit a quote request from the storefront. Confirm that it appears under Admin → Orders and Customers.

## Local development

1. Copy `.env.example` to `.env` and set your Supabase Session Pooler URL and unique owner credentials.
2. Run `npm install`.
3. Run `npx prisma generate` and `npx prisma migrate deploy`.
4. Run `npm run db:seed`.
5. Run `npm start`; storefront is at `/`, admin at `/admin`.

## Release boundary

Implemented: admin login, product create/edit, public active catalogue, search and filters, quote-request capture as draft orders, customer records, stock receipt and stock transfer between two warehouses, summary and audit events.

Not implemented: paid checkout, payment processing, customer self-service accounts, stock reservations, pallet dismantling into counted retail SKUs, returns, full B2B price lists, VAT/shipping calculations, finance reports, media uploads and granular staff management.

Quote requests are not paid orders or stock reservations. Confirm availability and terms manually. Do not rely on free-tier data storage as the only copy of business records.
