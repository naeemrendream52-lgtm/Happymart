# Happy Mart

Happy Mart is a responsive menswear storefront built with Next.js App Router, TypeScript, and Tailwind CSS. Its sample catalog includes 12 items across shirts and polos, pants and jeans, activewear, three-piece suits, and winter layers. Base prices are stored in USD.

## Run locally

Use Node.js 22.13 or newer and npm. The catalog uses MySQL when configured, with SQLite available for local development.

### Windows PowerShell

The Windows npm launcher works when PowerShell blocks `npm.ps1`. Run these commands from the `Happymart` folder. If dependencies are already installed, start with the second command.

```powershell
npm.cmd ci
npm.cmd run dev
```

### macOS and Linux


```bash
npm ci
npm run dev
```

Open http://localhost:3000. The default demo checkout requires zero accounts or credentials and collects zero payment details. From a product page, add an in-stock variant, open your cart, and select **Place demo order** at checkout.

## Admin portal

Open [http://localhost:3000/admin](http://localhost:3000/admin), or use **Admin portal** in the store footer. Before the first login, generate local credentials from the project folder.

```powershell
npm.cmd run admin:setup
```

On macOS or Linux use `npm run admin:setup`. The command writes credentials to the ignored `.env.local` file and leaves existing configured values intact. Restart Next.js after setting credentials. Use the `ADMIN_PASSWORD` value from that file at the sign-in screen.

Select **Add product** to enter details, upload photos, and set variant prices and stock. Choose **Published** to show a listing in the shop, or save it as a **Draft** while you work. Select **Edit** to update a listing or move it back to **Draft**. Published changes also apply to checkout pricing and stock validation.

The catalog database holds listing edits and uploaded photos. For a public deployment, use HTTPS, set the admin secrets in your host?s secret settings, and apply rate limits to admin sign-in.

## Configure MySQL

Create a MySQL 8.4 database and a dedicated application user with `CREATE`, `SELECT`, `INSERT`, and `UPDATE` privileges on that database. Set `MYSQL_URL` in the server environment or in the ignored `.env.local` file.

```dotenv
MYSQL_URL=mysql://happy_mart_app:YOUR_PASSWORD@127.0.0.1:3306/happy_mart
```

Percent-encode special characters in the username and password. For a local connection without TLS, set `MYSQL_PUBLIC_KEY_FILE` to the trusted `public_key.pem` in the MySQL data directory so the connector can authenticate on a fresh server. Remote connections require TLS with certificate verification. If the database requires a private CA, set `MYSQL_CA_FILE` to that certificate?s path. Back up the MySQL database for deployment because it contains the catalog and uploaded photos.

For a new shop, start the app and it will create the catalog tables and seed them once. If you already have a SQLite catalog, **stop the app before switching**. With `MYSQL_URL` pointing to an empty MySQL database, run:

```powershell
npm.cmd run db:migrate
```

On macOS or Linux use `npm run db:migrate`. Then restart the app. Migration copies listings, draft status, revisions, and uploaded images in one transaction. It preserves the SQLite file and refuses to import into an initialized catalog.

With `MYSQL_URL` blank, the app creates or reopens `data/catalog.sqlite`. Set `CATALOG_DB_PATH` to override that location. Keep the SQLite file on a writable persistent volume and back it up if you use this mode.

If this Windows workspace has the local portable MySQL instance provisioned, restart it in its own PowerShell terminal using `& '.\data\mysql-local\start.cmd'` before starting Next.js.

## Country-based prices

Catalog and admin prices are stored in USD. The storefront selects a supported shopping currency using the visitor's country header, then the browser's language region, then `STORE_DEFAULT_COUNTRY`. It shows USD when a country has no supported currency. Shoppers can override the currency from the globe control in the header and select **Automatic** to follow country detection again.

Vercel, Cloudflare, and CloudFront country headers are recognized. If your reverse proxy provides a different country header, set `STOREFRONT_COUNTRY_HEADER` to its name and configure the proxy to supply the visitor's two-letter country code. Localhost does not have a proxy-provided country by default.

Rates come from [Frankfurter](https://frankfurter.dev/) and refresh at most every six hours per server process. A cached rate less than 24 hours old can cover a temporary outage. If a rate is unavailable, the storefront displays a notice and prices in USD. You can set specific rates on the server with `STORE_FX_RATES`, a JSON object mapping currency codes to units per USD. Review configured rates before accepting payments.

Price-filter URLs carry the currency of the range. Checkout independently recalculates current prices, and order confirmations retain the order currency. With Stripe test mode configured, Checkout is created in that currency. Verify the currencies your Stripe account supports before accepting live payments. [Stripe currency support](https://docs.stripe.com/currencies)

## Enable Stripe test checkout

Copy `.env.example` to `.env.local`. In PowerShell use `Copy-Item .env.example .env.local`. Set `STRIPE_SECRET_KEY` to a Stripe sandbox secret key and set `SITE_URL` to the exact store origin, with HTTPS outside local development. Restart Next.js and open that exact origin. The storefront sends shoppers to Stripe-hosted Checkout and uses Stripe’s server API to verify completed payment and retrieve the purchased line items. Use Stripe’s published test card details. Leaving the key blank restores demo checkout.

Checkout submits product IDs, variant IDs, and quantities. The server resolves current stock and unit prices from the catalog. The checkout endpoint keeps the secret key on the server and accepts test keys only. A shopper’s confirmation stays accessible in the same browser for seven days. Demo confirmations are browser-bound, simulated receipts. Cart contents are stored locally per browser.

## Verify

In Windows PowerShell, use the Windows launchers.

```powershell
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd test
npm.cmd run test:admin
```

On macOS and Linux, run the following commands.


```bash
npm run build
npx playwright install chromium
npm test
npm run test:admin
```

The Playwright suite starts the production build on localhost port 3100 in demo mode. It exercises desktop and mobile browsing, URL filters and sorting, stock, cart quantity and persistence, confirmation, and server-side price validation. The separate admin suite starts a second server with an isolated catalog and exercises login, image uploads, draft and publication changes, and checkout pricing. To run that suite against MySQL, set `MYSQL_TEST_URL` in the test process to a disposable database with the same privileges. A Stripe sandbox account and key are required to run a transaction on Stripe.

## Update the catalog

Use the admin portal to maintain the active catalog. Edit [src/lib/catalog.ts](src/lib/catalog.ts) to change the sample products for new databases or adjust the three category labels and store currency. Existing database entries are edited in the portal. The menswear upgrade adds the 12 sample garments once and moves unchanged products from the previous sample catalog to Draft. Products with admin edits and products created in the portal retain their existing data and visibility. Prices in the seed source are stored as integer cents.

## Before accepting live orders

- Deploy to a host with a Next.js server runtime and configure a production HTTPS domain and site origin.
- Load your actual products into the persistent catalog. Connect durable order storage, record each paid order once, reserve or decrement stock atomically, and protect checkout creation with rate limits.
- Configure the live payment account and add live-mode support. Wire verified Stripe webhooks to durable order records and fulfillment so orders are processed even when a buyer closes the return page.
- Configure shipping regions and rates, tax, fulfillment, and transactional email. The sample total covers merchandise only. Update store policies and replace sample copy and images with approved content.

See [Next.js setup](https://nextjs.org/docs/app/getting-started/installation), [Stripe testing](https://docs.stripe.com/testing), and [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

## Sample imagery

The built-in ImageGen tool produced the [menswear hero and product photos](public/images). The hero is a fashion editorial photographed in a concrete studio, and each of the 12 garments has a studio photo and a close-up. The assets are optimized WebP files.

<details>
<summary>ImageGen prompts</summary>

**Menswear hero**

```text
Photoreal fashion editorial campaign hero photograph only, no typography or branding. Landscape 3:2. A stylish South Asian male in his late twenties, slightly wavy dark hair, no sunglasses, wearing an open charcoal wool overshirt over a warm ivory crew-neck knit and relaxed dark tailored trousers. Hips to head editorial framing with generous breathing room above head, figure centered horizontally at roughly 60% and shoulders readable. He looks slightly off-camera with a quiet grounded expression, one hand in pocket. Set in a modern sandstone and warm gray concrete brutalist studio with one diagonal shaft of amber daylight from upper right and soft film grain, high-end independent menswear catalog art direction, authentic skin and fabric textures, warm shadow tones and architectural composition, simple uncluttered background. Keep his entire head visible and put visual interest at center, no logos, no words, no graphics, no watermarks.
```

**Catalog photography**

```text
Create ONE photoreal men's fashion ecommerce product photography contact sheet, exact 4 columns × 3 rows, perfectly regular nonoverlapping tiles, landscape 4:3 overall with square cells, no panels/borders/gutters, NO text labels or watermarks. Every garment entirely contained within its own square tile with clear empty margins, centered, photographed on a pale warm greige seamless studio background, subtle soft editorial lighting. All 12 images must be true ghost mannequin or elevated flat lay showing front, no bodies or faces. Exact order left to right: row 1 (1) ivory long-sleeve Oxford button-down shirt (2) pale blue-and-white vertically pinstriped long-sleeve poplin button-down shirt (3) deep midnight-navy short-sleeve piqué polo shirt (4) olive tapered cotton chinos full front; row 2 (5) charcoal pleated tailored trousers full front (6) indigo straight-leg dark blue jeans full front (7) washed black slim-tapered jeans full front (8) heather-stone short-sleeve technical activewear tee; row 3 (9) graphite tapered tech track joggers full front with zip pockets (10) coordinated full charcoal three-piece suit ensemble arranged with jacket, visibly separate matching waistcoat underneath and matching folded trousers beside, no shirt or tie required (11) black quilted matte nylon puffer jacket (12) tobacco brown wool-blend button-front overshirt jacket. Keep tiles in order and ensure every row is exactly equal height. Realistic catalog photography and tactile fabric, natural shadows, consistent neutral background. Garments should fill 75 percent of each tile height with adequate empty margins.
```

**Garment close-ups**

```text
Make ONE 12-image photographic ecommerce close-up contact sheet, landscape 4:3 overall, EXACT equal regular 4 columns by 3 rows, square tiles, without gutters labels rules or typography. Menswear textile macro detail photography, warm studio light coherent gentle shadows, realistic weave. Each distinct subject stays within its tile. Exact order left to right: row 1 (1) ivory Oxford shirt button-down collar with crisscross cotton texture (2) light blue and white vertical pinstripe poplin cuff and white button (3) deep midnight navy piqué polo knit collar and placket with tonal buttons (4) olive chino waistband and slanted pocket with cotton twill stitching; row 2 (5) charcoal tailored trousers waistband and double pleats (6) indigo dark blue denim jeans metal rivet seam and front pocket (7) washed-black jean back pocket and gray seam with repurposed textured worn fabric (8) heather-stone performance tee breathable perforated knit with curved shoulder seam; row 3 (9) graphite running jogger pocket with subtle zipper and stretch fabric (10) matching charcoal suit jacket notch lapel beside a separate buttoned waistcoat (11) black matte puffer quilted baffling and front zipper (12) tobacco brown wool overshirt collar and chest pocket with visible heavy fibers. No words, no logos or people, use neutral substrate where visible. Clear boundaries at exactly quarter columns and thirds rows.
```

</details>
