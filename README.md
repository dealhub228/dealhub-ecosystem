# DealHub CZ

A responsive multilingual marketplace storefront for pallets, wholesale lots and individual retail products, initially focused on Czechia.

## Current implementation

- Responsive storefront for desktop and mobile
- DealHub CZ navy / orange brand system
- Russian, Czech and English interface switcher
- Category navigation and product search
- Demo catalogue with pallet and individual-product identifiers
- Condition and sorting filters
- Basket list and email inquiry handoff
- B2B inquiry entry point

The current catalogue is a **front-end demonstration**. Product records, prices, availability, accounts, checkout, warehouse balances and order management are not connected to a live backend yet. Demo records must not be presented as real stock or live offers.

## Development branch

`feature/dealhub-cz-storefront`

## Planned platform architecture

- Next.js application and server-side API
- PostgreSQL relational database
- Prisma schema and migrations
- Role-based authentication (owner/admin, warehouse operator, sales, B2B customer)
- Separate pallet and retail warehouse locations
- Inventory ledger for every receipt, transfer, reservation, sale, return and adjustment
- Pallet records linked to their component items where contents are known
- Retail SKU / EAN records and stock quantities
- Orders, customers, B2B price lists, payments and audit history

## Identifier conventions

- `PAL-00001` — full pallet
- `MIX-00001` — mixed pallet
- `SKU-00001` — individual retail product
- `B2B-00001` — wholesale lot

These are human-readable business identifiers. Database primary keys remain immutable internal IDs; EAN/GTIN is an optional external product identifier.

## Deployment

The existing repository is being used as the source for the replacement storefront. Production deployment should happen only after preview review and confirmation of the deployment target.

## Before accepting real orders

- Configure verified business contact details and legal company information
- Load real products, photos, condition grades, prices and stock
- Configure shipping zones, VAT/tax handling, returns and consumer terms for Czechia
- Connect payment provider and order notifications
- Test stock reservations, warehouse transfers, refunds and audit logging
- Configure backups, monitoring and access control
