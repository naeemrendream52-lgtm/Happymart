# Bazaar Lane

Bazaar Lane is a Pakistan-first, multi-vendor marketplace built with Next.js App Router, TypeScript, Tailwind CSS, Prisma and SQLite. The local demo runs with cash on delivery and needs no external credentials.

## Run locally

Use Node.js 20.9 or newer. From the workspace root in Windows PowerShell:

```powershell
cd 'Bazaar Lane'
npm.cmd ci
npm.cmd run db:setup
npm.cmd run dev
```

Open [http://localhost:3200](http://localhost:3200). In macOS and Linux shells, use `npm` for the same commands. Using `npm.cmd` in PowerShell avoids the `npm.ps1` execution-policy error.

`db:setup` creates a local `.env` with a random signing secret when needed, generates the Prisma client, applies the SQLite schema and seeds the catalog. The default database is `prisma/bazaar.db`. The seed is additive and preserves prior product and account edits. Deal and voucher windows are relative to the first seed. Admins can extend them from the dashboard.

## Demo accounts and routes

| Role | Email | Route |
| --- | --- | --- |
| Admin | `admin@bazaar.test` | `/admin` |
| Seller | `seller1@bazaar.test` through `seller6@bazaar.test` | `/seller/dashboard` |
| Buyer | `buyer@bazaar.test` | `/account` |

All demo accounts use `BazaarDemo!26`. Use guest checkout to shop without signing in. Categories live at `/category/[slug]` and public seller storefronts at `/seller/[slug]`.

The empty cart offers single-seller and two-seller sample carts. For a manual walkthrough, search **Studio ANC Headphones**, select **Sand**, and add one. Search **Magnetic Power Bank** and add it. Apply **LANE500** in the cart for Rs. 500 off a merchandise subtotal of at least Rs. 3,000. Pick a city, enter demo delivery details, and place a cash-on-delivery order. Keep the signed order link to view both seller shipments. Links are valid for 30 days. An order placed while signed in as a buyer also appears under that account.

The first seller, Audio Avenue, can manage the headphones and its shipment. Pocket Supply owns the power bank and its own shipment. Seller shipment statuses progress from Placed to Packed, Shipped and Delivered. COD remains due until an operational payment reconciliation process is connected.

## Catalog and verification

The 48 products and six fictional sellers are defined in `prisma/seed.mjs`. Replace the demo entries with a catalog import for a live store. Campaign and product photography are original generated assets stored under `public/`. Product pages show the packshot and a close-up view. Seller dashboard product forms also accept HTTPS images.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test
```

The Playwright suite starts the built app at port 3201, creates an isolated seeded database, and removes its database when finished. It covers a guest two-seller COD purchase, a duplicate checkout request, seller stock and fulfillment changes, cross-seller authorization, admin promotion workflows, Buy Now and out-of-stock variants. It checks browser layout and keyboard focus at 375 px and 1440 px and writes screenshots under `test-results/screenshots/`.

## Optional Stripe test checkout

If an eligible Stripe test account is available, set `STRIPE_TEST_SECRET_KEY` to its `sk_test_` key and set `SITE_URL` to the address shoppers are using. The card option sends shoppers to Stripe-hosted Checkout in test mode. Bazaar Lane verifies the session, order reference, currency and exact total server-side before changing payment status.

Forward signed `checkout.session.completed` and `checkout.session.expired` test events to `/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` to the endpoint signing secret. The webhook lets the server reconcile even if the shopper closes Stripe. Expired sessions release reserved inventory. The receipt also refreshes the provider status when opened. This integration charges a test platform account and has no seller payout logic. [Stripe fulfillment documentation](https://docs.stripe.com/checkout/fulfillment)

## Before launch

- Review and resolve npm dependency advisories for the Prisma configuration toolchain before deployment.
- Replace all demo accounts, set `SHOW_DEMO_ACCOUNTS=false`, and provision production identities with password recovery, login rate limiting and admin MFA.
- Configure HTTPS, a secret manager, and a durable production database with backups, migration and restore procedures. The current SQLite schema and setup command target local development.
- Connect courier rates and serviceability, tracking, COD collection and reconciliation, and transactional email or SMS for receipts and shipment updates.
- Onboard a payment provider that supports your Pakistan-registered business, PKR and marketplace seller settlement. Implement live credentials, signed webhooks, retries, refunds, disputes, payment reservation reconciliation and seller settlement before enabling live cards. Confirm merchant availability directly with the provider. [Stripe availability](https://stripe.com/global)
- Replace sample products, shipping rules and promotional terms. Add operational processes for returns, taxes and invoicing, privacy, and seller onboarding.
