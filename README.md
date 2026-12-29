# DealHub CZ

Responsive Czech-first marketplace for pallets, wholesale lots and individual retail products.

## Current implementation

- Responsive storefront in Czech, Russian and English, with Czech as the first-visit default
- Ten product categories, search, condition, availability and maximum-price filters, and price sorting
- PostgreSQL-backed public catalogue endpoint for active products
- Basket-based quote request form; requests are stored as draft orders and customer records (no payment is taken)
- Node.js / Express API with PostgreSQL via Prisma
- Session-based admin authentication with bcrypt password hashes, rate-limited login and role checks
- Admin dashboard: metrics, catalogue create/edit, product search, orders and customer lists
- Two independent warehouse records: PALLET and RETAIL
- Stock receipt and paired warehouse transfers with an append-only movement log
- Audit events for product and stock changes
- Render deployment Blueprint and initial PostgreSQL migration

## Development

See [deployment and admin setup](docs/DEPLOYMENT.md) and [platform architecture](docs/ARCHITECTURE.md).

## Product identifiers

- `PAL-00001` — full pallet
- `MIX-00001` — mixed pallet
- `SKU-00001` — individual retail product
- `B2B-00001` — wholesale lot

## Release boundary

The public catalogue and quote request flow require the new Node.js service and PostgreSQL database. The current Render website is still a static site on `main`; it has not been replaced. The new Render Blueprint is prepared but its first sync is blocked until billing information is added to the Render workspace.

Quote requests create draft records for follow-up; they are not paid orders or confirmed stock reservations. Checkout, payment processing, customer accounts, pallet dismantling, VAT/shipping/returns, full finance reports, backups and production security review remain future work. Do not accept payments or promise stock availability until those workflows are implemented and tested.
