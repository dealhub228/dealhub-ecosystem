# DealHub CZ — Platform architecture

## Product direction

Replace the previous corporate landing page with one Czech-first commerce platform branded **DealHub CZ**. The first release serves retail shoppers and wholesale buyers. The same product, inventory and order domain must support a future physical shop and additional sales channels.

## Application boundaries

1. **Storefront** — public catalogue, search, category filters, basket and quote-request capture. Checkout and customer accounts are later phases.
2. **Admin** — catalogues, pallet intake, product records, warehouse operations, orders, customers, pricing, language content, finance reports and audit log.
3. **B2B portal** — business verification, customer-specific price lists, bulk enquiries and wholesale orders.
4. **Operations API** — validated server-side commands shared by storefront, admin and B2B.
5. **Database** — PostgreSQL as the source of truth. No stock or price is authoritative in browser storage.

## Domain model (initial)

- `Product`: immutable UUID, public code, type (PALLET, MIXED_PALLET, RETAIL_SKU, WHOLESALE_LOT), title, description, category, brand, condition grade, EAN/GTIN, publication status.
- `Pallet`: product reference, pallet number, dimensions/weight, manifest status, source, condition notes, acquisition cost.
- `PalletItem`: optional known contents and quantities for a pallet. Unknown contents must be explicitly marked unknown, never fabricated.
- `Warehouse`: named physical location, active flag, address and timezone.
- `WarehouseLocation`: aisle / rack / shelf / floor position within a warehouse.
- `InventoryBalance`: derived quantity by product, warehouse and location; updated only through inventory transactions.
- `InventoryTransaction`: append-only movement record: receipt, transfer-out, transfer-in, reservation, release, sale, return, write-off or correction; actor, timestamp, reason and source document required.
- `Customer` and `BusinessProfile`: contact data, billing/shipping addresses, company identifiers and verification state.
- `PriceList` and `PriceListItem`: currency, VAT treatment, validity and customer segment.
- `Order`, `OrderLine`, `Payment`, `Shipment`, `Return`: lifecycle and external references.
- `AuditEvent`: actor, action, entity, before/after summary and timestamp for privileged changes.

## Warehouse rules

- The pallet warehouse and retail warehouse are separate warehouse records, not two labels over one stock number.
- Moving goods between warehouses creates paired transfer-out and transfer-in transactions linked by one transfer ID.
- Breaking down a pallet is an explicit dismantling operation. It decreases the pallet's available quantity and increases retail SKU quantities only for items actually counted and recorded.
- Reservations reduce available-to-sell quantity without deleting physical on-hand quantity.
- Corrections require a reason and an audit event. Never silently overwrite stock counts.
- Each stock change must be idempotent and transactionally safe.

## Identifier rules

Human-readable codes are generated server-side and are unique:
- `PAL-00001` — full pallet
- `MIX-00001` — mixed pallet
- `SKU-00001` — retail item
- `B2B-00001` — wholesale lot

Each record also has an immutable database UUID. EAN/GTIN is an optional product identifier and is not a replacement for the internal ID.

## Roles and security

Initial roles: Owner, Administrator, Warehouse Operator, Sales Manager, Finance, B2B Customer and Retail Customer. Enforce permissions on the server for every write. Require MFA for privileged accounts where supported. Keep secrets in deployment environment variables, never in the repository. Record privileged operations in the audit log.

## Localisation and money

Launch languages: Czech (default), Russian and English. Store translated content separately from product identity. Store money as integer minor units with an ISO currency code; never use floating-point arithmetic for prices. Persist VAT treatment and the applicable rate per order line at the time of sale. Display CZK by default; add other currencies only with explicit exchange-rate and rounding rules.

## Delivery sequence

1. Replace the public landing page with responsive storefront shell and clearly marked sample catalogue.
2. Add backend project, PostgreSQL schema, migrations, authentication and role checks.
3. Build product/pallet CRUD and media management.
4. Implement warehouse ledger, receiving, transfer and pallet breakdown workflows.
5. Add paid checkout, order lifecycle, customer accounts and stock reservations after quote-request flow is validated.
6. Add B2B profiles, price lists and bulk order workflow.
7. Add finance reports, export, audit views and operational dashboards.
8. Test security, backup/restore, tax, shipping, returns and production monitoring before accepting payments.

## Release boundary

The new Node.js storefront can read published products and store quote requests as draft orders once deployed with PostgreSQL. Quote requests do not reserve stock or confirm price, delivery or availability. The current public Render site is still the old static service until the new service is deployed and verified. Do not accept payments until checkout, tax, shipping, returns, privacy, backups and security workflows are implemented and tested.
