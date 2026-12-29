# DealHub CZ

Responsive Czech-first marketplace for pallets, wholesale lots and individual retail products.

## Current implementation

- Branded responsive storefront (RU / CS / EN)
- Search, category navigation, demo catalogue and basket inquiry
- Node.js / Express API with PostgreSQL via Prisma
- Session-based admin authentication with bcrypt password hashes and rate-limited login
- Role checks for owner, administrator, warehouse, sales and finance
- Admin dashboard: metrics, catalogue create/edit, product search, orders and customer lists
- Two independent warehouse records: PALLET and RETAIL
- Stock receipt and paired warehouse transfers with an append-only movement log
- Audit events for product and stock changes
- Render deployment blueprint and initial PostgreSQL migration

## Development

See [deployment and admin setup](docs/DEPLOYMENT.md) and [platform architecture](docs/ARCHITECTURE.md).

## Product identifiers

- `PAL-00001` — full pallet
- `MIX-00001` — mixed pallet
- `SKU-00001` — individual retail product
- `B2B-00001` — wholesale lot

## Release boundary

The public storefront still uses a demo catalogue. The new backend/admin service is not live until the Render Blueprint is reviewed, provisioned and configured. No real stock, checkout, payment or order workflow is connected to the public storefront yet. Do not accept real orders until VAT, shipping, returns, privacy, backups and production checks are complete.
