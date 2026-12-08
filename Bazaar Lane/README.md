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

Shoppers can save products from catalog cards or product pages and find them under the header’s Wishlist link. The homepage shows the last six products viewed and has a Clear history control. Both lists are kept in the current browser. Current listings, prices and stock status are loaded from the catalog when the lists open.

Use Compare on product cards or product pages to compare up to four items at `/compare`. The comparison stays in the current browser and shows live prices, available variants, sellers and specifications. Product pages also suggest in-stock alternatives in the same category and let shoppers share the public product link.

The empty cart offers single-seller and two-seller sample carts. For a manual walkthrough, search **Studio ANC Headphones**, select **Sand**, and add one. Search **Magnetic Power Bank** and add it. Apply **LANE500** in the cart for Rs. 500 off a merchandise subtotal of at least Rs. 3,000. Pick a city, enter demo delivery details, and place a cash-on-delivery order. Keep the signed order link to view both seller shipments. Links are valid for 30 days. An order placed while signed in as a buyer also appears under that account.

The first seller, Audio Avenue, can manage the headphones and its shipment. Pocket Supply owns the power bank and its own shipment. Seller shipment statuses progress from Placed to Packed, Shipped and Delivered. At the Shipped step, the seller enters a courier and tracking number. Buyers see those details and a shipment timeline in their private order page. Existing shipments retain their current status and show timestamps as new updates are recorded.

Signed-in buyers can review a product from their delivered order. Each buyer has one review per product, and submitting or editing sends it to `/admin/reviews` for moderation. Only published reviews count toward the public product rating. Public reviews identify authors as verified buyers and keep account names private.

Signed-in buyers can request a return for a delivered order line, choose a quantity and add a reason. Sellers use `/seller/dashboard/returns` to approve with return instructions, decline with a reason, or record that an approved parcel has arrived. Buyers see the status and seller response on their order page. Returns are tracked manually. Use the payment provider’s own workflow for refunds and the inventory tools for any restocking.

The seller's Inventory page at `/seller/dashboard/inventory` shows stock counts, flags variants with one to five units left or zero stock, and links to the stock editor. Sellers can download their full inventory as a CSV with PKR prices and stock counts. Sellers only see variants and returns from their own store.

Buyer accounts have an address book at `/account/addresses`. Checkout preselects the default saved address and can switch to another saved address or accept one-time delivery details. Buyers can use Buy again from an order page to add available variants at current catalog prices. The store preserves existing cart lines and reports skipped items and quantity limits.

At `/admin/cod`, admins can filter orders by reference and delivery or collection status. Once all shipments arrive, an admin can use a courier's settlement record to enter the exact cash amount and a settlement reference. The order changes to Collected and stores who recorded it and when. This is a manual order-level reconciliation workflow. It does not move funds or pay sellers.

After pulling these features into an existing local setup, run `npm.cmd run db:setup` and restart the app to apply the additive SQLite schema.

## Catalog and verification

The seed catalog contains 10,158 demo products in 21 categories from six fictional sellers. The 10,000 generated listings are split evenly among 10 departments. They use distinct model codes, prices and stock levels, and share representative photos with their 100 base product families. The assortments are defined in `prisma/seed.mjs`, `prisma/catalog-expansion.mjs`, `prisma/department-catalog.mjs`, and `prisma/bulk-catalog.mjs`. The department catalog adds 100 products in 10 categories. Run `npm.cmd run db:seed` in an existing local checkout to add the demo products. The seed preserves existing product edits and stock. Replace the demo entries with a catalog import for a live store. Campaign and product photography are original generated assets stored under `public/`. Product pages show the packshot and a close-up view. Seller dashboard product forms also accept HTTPS images.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test
```

The Playwright suite starts the built app at port 3201 and a local S3 test service at port 3202. It creates an isolated seeded database and removes it when finished. The photo upload test uses dummy credentials and exercises draft and published image access locally. It covers a guest two-seller COD purchase, a duplicate checkout request, seller stock and fulfillment changes, cross-seller authorization, shipment tracking and cash reconciliation, admin promotion workflows, Buy Now and out-of-stock variants. It checks browser layout and keyboard focus at 375 px and 1440 px and writes screenshots under `test-results/screenshots/`.

## Optional Stripe test checkout

If an eligible Stripe test account is available, set `STRIPE_TEST_SECRET_KEY` to its `sk_test_` key and set `SITE_URL` to the address shoppers are using. The card option sends shoppers to Stripe-hosted Checkout in test mode. Bazaar Lane verifies the session, order reference, currency and exact total server-side before changing payment status.

Forward signed `checkout.session.completed` and `checkout.session.expired` test events to `/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` to the endpoint signing secret. The webhook lets the server reconcile even if the shopper closes Stripe. Expired sessions release reserved inventory. The receipt also refreshes the provider status when opened. This integration charges a test platform account and has no seller payout logic. [Stripe fulfillment documentation](https://docs.stripe.com/checkout/fulfillment)

## Optional Amazon S3 product photos

The storefront runs with its bundled catalog images and HTTPS image links. To enable seller uploads, create a private bucket using [the provided CloudFormation template](infra/product-media.yml) in your chosen AWS region, or use an existing private bucket. Keep S3 Block Public Access enabled. The template retains the bucket if its stack is deleted.

Set `S3_BUCKET` to the bucket name and `AWS_REGION` to its region, then restart Bazaar Lane. The AWS SDK uses the server's role or locally configured AWS profile. Give that identity `s3:GetObject`, `s3:PutObject`, and `s3:DeleteObject` on `arn:aws:s3:::YOUR-BUCKET/products/*`. Delete permission is used to clean up failed product saves. Use an IAM role in production and keep credentials in AWS configuration or your hosting secret manager. See the [AWS credential provider guide](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html).

Approved sellers can choose a JPEG, PNG, or WebP of up to 5 MB in the product editor. Bazaar Lane validates and converts it to WebP before storing it. The application serves photos for published products through its own URL. Draft photos can be previewed by their seller. Replaced photos stay in S3 and can be reviewed for manual cleanup. `S3_ENDPOINT` is optional for a trusted S3-compatible development endpoint and should be empty when using AWS.

## Before launch

- Review and resolve npm dependency advisories for the Prisma configuration toolchain before deployment.
- Replace all demo accounts, set `SHOW_DEMO_ACCOUNTS=false`, and provision production identities with password recovery, login rate limiting and admin MFA.
- Configure HTTPS, a secret manager, and a durable production database with backups, migration and restore procedures. The current SQLite schema and setup command target local development.
- Connect courier rates and serviceability, automated tracking, COD settlement imports, and transactional email or SMS for receipts and shipment updates.
- Onboard a payment provider that supports your Pakistan-registered business, PKR and marketplace seller settlement. Implement live credentials, signed webhooks, retries, refunds, disputes, payment reservation reconciliation and seller settlement before enabling live cards. Confirm merchant availability directly with the provider. [Stripe availability](https://stripe.com/global)
- Replace sample products, shipping rules and promotional terms. Add operational processes for returns, taxes and invoicing, privacy, and seller onboarding.
