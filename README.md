# EaseShopping API

The backend of EaseShopping, an online shop where several sellers can sell their products. It serves a customer storefront and an admin and seller panel, which live in their own repositories.

**Built with** NestJS 12 on Node 24, TypeScript, PostgreSQL, TypeORM, `@nestjs/authentication`, SSLCommerz, and Nodemailer with Brevo.

## What it does

- **Accounts:** sign-up with email verification, password reset, short-lived tokens with renewal, and login limits. Customers log in at `POST /auth/login`, sellers and admins at `POST /auth/staff/login`.
- **Catalogue:** products, categories, brands, stock, CSV import, and filters.
- **Shopping:** cart, wishlist, addresses, coupons, and checkout by cash on delivery or online payment.
- **Sellers:** applications, product approval, their own orders and sales figures, and withdrawals up to the balance they earned.
- **Reviews:** customers review what they received. Admins can hide reviews, and anyone can report a product.
- **Content:** blog, banners, flash sale, menus, SEO texts, and a newsletter.

## About this version

EaseShopping began as a team project with NestJS 9 and MongoDB. The original is kept at the tag [`v1-team`](../../tree/v1-team).

**The original team:** Rahim Uddin Rafin, Mubtasimur Rahman, Mohammad Iqbal Hasan, Toukir Ahammed, Rahat Kabir, Sayem Mahmud and p32929.

Rahim Uddin Rafin later upgraded this backend alone. Compared with `v1-team`:

| | `v1-team` | Now |
|---|---|---|
| Database | MongoDB, with no links enforced between collections | PostgreSQL, with foreign keys, unique rules and migrations |
| Access | Most routes were open to anyone | Every route needs a login unless it is marked public, and roles are checked |
| Accounts | Firebase, and a login that trusted the email in the request | Own accounts with `@nestjs/authentication`, and hashed passwords |
| Checkout | Trusted the prices sent by the browser | Prices are calculated on the server, and stock is locked in a transaction |
| Online payment | The browser's word was enough | Each payment is confirmed with SSLCommerz, and unpaid orders return their stock. Admins get a list of payments that need a refund |
| Secrets | Some were written in the code | Read from the environment and checked at startup |
| Tests | Generated placeholders | Unit tests, and end-to-end tests against a real PostgreSQL database |
| Large lists | Loaded whole, on every visit | Loaded page by page, as `{ items, total }` |
| API documentation | None | OpenAPI, in [`openapi.json`](openapi.json) |

The design and the plan are in [`docs/superpowers`](docs/superpowers).

## Run it

You need Node 24.9 or newer and Docker.

```bash
npm ci
cp .env.example .env      # then fill in the empty values
npm run db:up             # starts PostgreSQL on port 5433
npm run migration:run
npm run seed:demo         # sample shop, for development only
npm run start:dev
```

The API runs on <http://localhost:8000>, and its documentation is at <http://localhost:8000/docs>.

To use the admin panel, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`, run `npm run seed:admin`, and log in with them.

### Settings

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `JWT_SECRET_KEY` | Signs logins. At least 32 characters |
| `CORS_ORIGINS` | Frontend addresses, separated by commas |
| `API_URL`, `FRONTEND_URL` | Public addresses, used in payment redirects and in the links of emails |
| `STORE_ID`, `STORE_PASSWORD` | SSLCommerz store |
| `TRUSTED_PROXIES` | How many proxies stand in front of the API, so that login limits count visitors and not the proxy. 0 by default |
| `PORT` | Optional. 8000 by default |
| `DATABASE_POOL_SIZE` | Optional. How many database connections each instance may use. 10 by default |
| `SHIPPING_FLAT_RATE` | Optional. 50 by default |
| `SSLCOMMERZ_LIVE` | Optional. `true` takes real payments |
| `CRON_SECRET` | Optional. At least 16 characters. Lets the hosting start the job that closes unpaid orders, see [Vercel and Neon](#vercel-and-neon) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional. Where uploaded pictures are kept. Without them, uploads are off |
| `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Brevo's SMTP login and key, and a sender verified in Brevo. Without them, emails are printed in the terminal in development, and sign-up is off in production |
| `SMTP_HOST`, `SMTP_PORT` | Optional. Brevo's server by default |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Optional. Used by `npm run seed:admin` |

## Test it

```bash
npm run db:up
npm test                  # unit tests
npm run test:e2e          # end-to-end tests, in their own databases
```

The tests need no `.env`. Payments and email are replaced with fakes.

## Change it

```
src/
  modules/
    accounts/          sign-up and login, users, addresses
    catalog/           products, their CSV import, categories, brands, stock
    sales/             cart, wishlist, coupons, orders, payments
    sellers/           applications, withdrawals and their methods
    feedback/          reviews and reported items
    content/           blog, banners, flash sale, menus, SEO, newsletter
    site/              home page, dashboard, health check
    mail/              sends emails
    uploads/           lets browsers send pictures to Cloudinary
  common/              code that several features use
  config/              environment settings
  database/            migrations and sample data
  openapi/             API documentation
test/                  end-to-end tests
```

Each feature folder holds its own module, controller, service, DTOs and entities.

- Before committing: `npm run lint`.
- After changing an entity: `npm run migration:generate -- src/database/migrations/<Name>`, then add the new class to `src/database/migrations/index.ts`.
- After changing a route: `npm run openapi:export`, and commit `openapi.json`.

## Deploy it

```bash
docker build -t easeshopping-api .
docker run --rm --env-file .env easeshopping-api node node_modules/typeorm/cli.js -d dist/database/data-source.js migration:run
docker run -p 8000:8000 --env-file .env easeshopping-api
```

Inside a container, `localhost` is the container itself. In `.env`, give `DATABASE_URL` the address of the database server. For a PostgreSQL on the same Mac or Windows computer, that is `host.docker.internal`.

Run the migrations before each new version starts. For the first admin, run `node dist/database/seeds/seed-admin` in the image the same way.

- `GET /health` answers `{"status":"ok"}`, or 503 while the database cannot be reached.
- Logs are one JSON record per line. Each answer has an `X-Request-Id` header, and the records of that request carry the same ID.

### Vercel and Neon

The live demo runs on Vercel, with its database on Neon. `vercel.json` holds the setup: the app runs in Singapore, so create the Neon project there too.

1. Copy the connection address from Neon with **connection pooling off**. The app keeps its own small pool, and Neon's pooler refuses its time limits for queries.
2. Put that address in `.env` as `DATABASE_URL`, then run `npm run migration:run` and `npm run seed:admin`.
3. In the Vercel project, set the required settings above, and these:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_POOL_SIZE` | `3`, because Vercel may run several instances |
| `TRUSTED_PROXIES` | `1`, which is Vercel itself |
| `CRON_SECRET` | A random text. Vercel sends it when it starts the job |

NestJS 12 consists of ES modules, and Vercel does not let compiled CommonJS code load those by default. `NODE_OPTIONS` in `vercel.json` allows it. Without it, every request fails with `ERR_REQUIRE_ESM`.

Vercel pauses the app between requests, so the timer that closes unpaid orders every 10 minutes cannot be relied on. Vercel therefore also calls `GET /cron/unpaid-orders` once a day, which is the most its free plan allows. Login limits are counted by each instance on its own.

The storefront needs these pages, because emails and payments link to them: `/verify-email`, `/reset-password`, `/unsubscribe`, `/payment_success`, `/payment_pending` and `/checkout`.
