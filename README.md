# DealHub CZ

Responsive Czech-first marketplace for pallets, wholesale lots and individual retail products.

## Current implementation

- Responsive storefront in Czech, Russian and English (Czech is the first-visit default)
- Ten categories, product search, condition, availability and maximum-price filters, and price sorting
- PostgreSQL-backed public catalogue of active products
- Basket quote request form; requests are stored as draft orders and customer records (no payment is taken)
- Customer registration and sign-in with bcrypt password hashing and server-side sessions
- Customer profile and request/order history; linking older guest requests is held until email verification is available
- Node.js / Express API with Prisma and PostgreSQL
- Admin sign-in with bcrypt password hashes, rate-limited login and role checks
- Admin dashboard: metrics, catalogue create/edit, inventory, customer and order lists
- Two independent warehouses: PALLET and RETAIL
- Stock receipt and paired warehouse transfers with an append-only inventory movement ledger
- Audit events for privileged product and stock changes

## Free starter deployment

- Render Free hosts the Node.js app. The Free service sleeps after inactivity and can take around a minute to wake.
- Supabase Free provides PostgreSQL (500 MB included); inactive projects can pause after about seven days.
- The Render Blueprint is configured for one Free web service and an externally supplied Supabase database URL. It provisions no paid Render database.
- See [free deployment instructions](docs/DEPLOYMENT.md).

## Product identifiers

- `PAL-00001` — full pallet
- `MIX-00001` — mixed pallet
- `SKU-00001` — individual retail product
- `B2B-00001` — wholesale lot

## Release boundary

The existing Render production service is still the static site on `main`; it has not been replaced. The new free Blueprint has been planned but not yet approved or deployed. Supabase must first be created and the private `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` values supplied in Render.

Quote requests create draft records; they do not take payment or reserve inventory. Customer accounts are enabled, but email verification and password reset are not yet implemented. Paid checkout, stock reservations, pallet dismantling, returns, VAT/shipping, full finance reports, backups and production security review remain future work. Do not treat free-tier storage as the only copy of business data.
