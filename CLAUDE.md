# DealHub CZ — Claude Code Instructions

## Project overview
DealHub CZ is a Czech-first wholesale pallet and retail marketplace. It supports wholesale pallets/mixed lots and individual retail SKUs. The current storefront is a vanilla HTML/CSS/JavaScript frontend served by an Express application, with Prisma and PostgreSQL/Supabase behind it.

## Working rules
- The owner has explicitly requested a no-paid-subscriptions / no-new-costs phase. Do not add paid APIs, hosting, SaaS subscriptions, usage-based services, premium dependencies, or billing changes. Ask before anything that could create a cost.
- Treat `feature/dealhub-cz-storefront` as the live Render deployment branch. Never push directly to it, change its branch configuration, or deploy it as part of routine work. Work on a dedicated feature branch and open a pull request.
- Preserve the existing working customer registration, login, logout, customer session, catalog fallback, and current database. Do not replace authentication or session code without a separate reviewed plan.
- Never run destructive database operations: no database reset, schema drop, truncate, broad delete, or rewriting applied Prisma migrations.
- Do not expose, print, commit, or request secrets. Never read or edit production environment variable values. Keep `.env` and credentials out of Git.
- Do not change Supabase RLS policies or admin authorization blindly. Review table access and policies before proposing changes.
- Do not claim demo catalogue items are real inventory. Static preview items are examples only; requests for preview products must remain disabled.
- Do not invent business contact details, prices, stock quantities, suppliers, delivery promises, or legal claims.

## Current product constraints
- Supported storefront languages: Russian, Czech, English.
- Product families include pallets/mixed lots and retail goods: home/kitchen, electronics, tools, cosmetics/personal care, household chemicals, toys/children, clothing and other categories.
- Product conditions include A, B, C, Mixed / Untested where the data supports them.
- There are two planned warehouses; do not imply warehouse stock is integrated until the backend feature exists.
- Customer accounts currently have basic registration/login and request history. Email verification and password reset have not yet been implemented.
- The storefront currently runs on Render Free. Free hosting may sleep when idle; never promise uninterrupted 24/7 availability.

## Code map
- `index.html`: storefront structure, dialogs, catalog and navigation.
- `styles.css`: responsive visual system and mobile/desktop layouts.
- `app.js`: catalog rendering, search, filters, cart/request list, language selection and customer portal.
- `server.js`: Express API, sessions and backend behavior.
- `admin.js`: admin interface.
- `prisma/schema.prisma` and `prisma/migrations/`: database model and migrations.

## Quality checklist
1. Keep mobile layouts usable at 360–430 CSS px and desktop layouts at tablet/laptop widths.
2. Keep controls keyboard-accessible, labeled, and large enough for touch.
3. Escape untrusted values before inserting them into HTML.
4. Preserve current RU/CZ/EN translation behavior.
5. For frontend-only edits, run `npm run check` and verify the HTML/CSS selectors referenced by JavaScript exist.
6. For Prisma changes, run `npx prisma validate`; do not apply migrations to production without explicit review.
7. Make focused changes, explain what changed and what was not verified, then open a PR for review.
8. Do not merge or deploy without the project owner's explicit approval.

## Communication
Use concise Russian status updates for the owner. Distinguish implemented behavior from ideas and unverified assumptions. Report any blocker instead of inventing a successful result.
