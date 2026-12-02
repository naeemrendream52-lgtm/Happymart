# Happy Mart

Happy Mart is a responsive houseplant and plant-care storefront built with Next.js App Router, TypeScript, and Tailwind CSS. The seed catalog contains nine products across houseplants, pots and planters, and plant care. Prices are in USD.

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

Use the admin portal to maintain the active catalog. Edit [src/lib/catalog.ts](src/lib/catalog.ts) to change the sample products for new databases or adjust the three category labels and store currency. Existing database entries are edited in the portal. Prices in the seed source are stored as integer cents.

## Before accepting live orders

- Deploy to a host with a Next.js server runtime and configure a production HTTPS domain and site origin.
- Load your actual products into the persistent catalog. Connect durable order storage, record each paid order once, reserve or decrement stock atomically, and protect checkout creation with rate limits.
- Configure the live payment account and add live-mode support. Wire verified Stripe webhooks to durable order records and fulfillment so orders are processed even when a buyer closes the return page.
- Configure shipping regions and rates, tax, fulfillment, and transactional email. The sample total covers merchandise only. Update store policies and replace sample copy and images with approved content.

See [Next.js setup](https://nextjs.org/docs/app/getting-started/installation), [Stripe testing](https://docs.stripe.com/testing), and [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

## Sample imagery

The built-in ImageGen tool produced the imagery in `public/images/`. The hero prompt requested a photoreal editorial scene of a mature monstera, trailing pothos, and rubber plant on a walnut console, with olive-cream plaster and strong side sunlight. The catalog prompt requested a nine-item studio contact sheet with a pale sage backdrop, featuring the five houseplants, two planters, green watering can, and brass mister used in the catalog. A second studio contact sheet requested close-up foliage and material details for the same nine products. The photos were exported as WebP assets.


<details>
<summary>ImageGen prompts</summary>

**Hero**

Photoreal editorial houseplant store hero photo, landscape 3:2. A large mature lush monstera deliciosa in a warm terracotta pot at the right, leafy potted pothos and rubber plant at left, all grouped on a walnut console against a pale warm olive cream plaster wall. Strong side sunlight and beautiful layered leaf shadows, rich dark forest greens, understated analog interior magazine aesthetic. Show the entire plant arrangement, foreground pots visible, close intimate room vignette. Full bleed, realistic textures, no text, no labels, no people.

**Product photography**

Create a single photographic catalog contact sheet in landscape 3:2 aspect ratio with precisely 3 columns by 3 rows, each cell equal-sized with no gap or frames, each for a distinct e-commerce item, coherent warm pale sage studio backdrop, natural side light, centered objects with generous empty margins in each cell, no text anywhere. Row 1 left to right: potted monstera deliciosa with distinct broad split leaves in tan pot; snake plant with straight variegated yellow edged leaves in ivory pot; golden pothos with cascading heart leaves in warm clay pot. Row 2 left to right: upright rubber plant with dark oval leaves in beige pot; ZZ plant stems filled with glossy paired leaflets in sage pot; a standalone matte cream ribbed ceramic cylinder planter atop its saucer, no plant. Row 3 left to right: freestanding orange terracotta pot with saucer without plant; matte dark forest green metal watering can with long narrow spout; aged brass bulb plant mister with pump. Keep every object fully within its own cell, no objects across borders. Commercial realistic product photo style.

**Gallery close-ups**

Photoreal commercial houseplant e-commerce photography contact sheet, landscape 3:2, precisely 3 columns by 3 rows of equal cells, no borders, no text. Nine alternate product details, tight camera crops showing material or foliage, centered, one subject per cell, soft natural side light and a pale sage backdrop for every cell. Row 1: detail of two richly green deeply split Monstera deliciosa leaves; tight details of yellow-edged striped upright snake plant leaves; detail of golden pothos vine with heart-shaped golden variegated leaves. Row 2: closeup of dark glossy oval rubber plant leaves; closeup of fleshy polished ZZ leaflets on stems; angled close view of the cream ribbed cylindrical ceramic planter lip and its texture. Row 3: close oblique view of the warm orange terracotta pot rim and rough clay; close angled view of the matte dark forest-green metal watering can handle, fill opening, and start of spout; angled detail of antique round brass plant mister with its pump and finger loop. Keep each composition in its own cell with no objects shared between cells.

</details>
