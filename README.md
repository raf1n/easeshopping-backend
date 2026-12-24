# EaseShopping API

The backend of EaseShopping, an online shop where several sellers can sell their products. It serves a customer storefront and an admin and seller panel, which live in their own repositories.

**Built with** NestJS 12 on Node 24, TypeScript, PostgreSQL, TypeORM, Firebase Authentication, SSLCommerz, and Nodemailer with Brevo.

## What it does

- **Catalogue:** products, categories, brands, stock, CSV import, and filters.
- **Shopping:** cart, wishlist, addresses, coupons, and checkout by cash on delivery or online payment.
- **Sellers:** applications, product approval, their own orders, and withdrawals.
- **Reviews:** customers review what they received. Admins can hide reviews, and sellers can report them.
- **Content:** blog, banners, flash sale, menus, SEO texts, and a newsletter.

## About this version

EaseShopping began as a team project with Express, NestJS and MongoDB. The original is kept at the tag [`v1-team`](../../tree/v1-team).

**The original team:** Rahim Uddin Rafin, Mubtasimur Rahman, Mohammad Iqbal Hasan, Toukir Ahammed, Rahat Kabir, Sayem Mahmud and p32929.

Rahim Uddin Rafin later upgraded this backend alone. Compared with `v1-team`:

| | `v1-team` | Now |
|---|---|---|
| Database | MongoDB, with no links enforced between collections | PostgreSQL, with foreign keys, unique rules and migrations |
| Access | Most routes were open to anyone | Every route needs a login unless it is marked public, and roles are checked |
| Checkout | Trusted the prices sent by the browser | Prices are calculated on the server, and stock is locked in a transaction |
| Online payment | The browser's word was enough | Each payment is confirmed with SSLCommerz |
| Secrets | Some were written in the code | Read from the environment and checked at startup |
| Tests | Generated placeholders | Unit tests, and end-to-end tests against a real PostgreSQL database |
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

To use the admin panel, set `SEED_ADMIN_EMAIL` in `.env` and run `npm run seed:admin`. Sign in with a Firebase email and password account that has the same, verified address.

### Settings

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `JWT_SECRET_KEY` | Signs logins. At least 32 characters |
| `CORS_ORIGINS` | Frontend addresses, separated by commas |
| `API_URL`, `FRONTEND_URL` | Public addresses, used in payment redirects |
| `STORE_ID`, `STORE_PASSWORD` | SSLCommerz store |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase service account |
| `PORT` | Optional. 8000 by default |
| `SHIPPING_FLAT_RATE` | Optional. 50 by default |
| `SSLCOMMERZ_LIVE` | Optional. `true` takes real payments |
| `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Optional. Brevo's SMTP login and key, and a sender verified in Brevo. The newsletter needs them |
| `SMTP_HOST`, `SMTP_PORT` | Optional. Brevo's server by default |
| `SEED_ADMIN_EMAIL` | Optional. Used by `npm run seed:admin` |

## Test it

```bash
npm run db:up
npm test                  # unit tests
npm run test:e2e          # end-to-end tests, in their own databases
```

The tests need no `.env`. Firebase, SSLCommerz and email are replaced with fakes.

## Change it

```
src/
  modules/<feature>/   controller, service, DTOs and entities of one feature
  common/              code that several features use
  config/              environment settings
  database/            migrations and sample data
  openapi/             API documentation
test/                  end-to-end tests
```

- After changing an entity: `npm run migration:generate -- src/database/migrations/<Name>`, then add the new class to `src/database/migrations/index.ts`.
- After changing a route: `npm run openapi:export`, and commit `openapi.json`.

## Deploy it

```bash
docker build -t easeshopping-api .
docker run --rm --env-file .env easeshopping-api node node_modules/typeorm/cli.js -d dist/database/data-source.js migration:run
docker run -p 8000:8000 --env-file .env easeshopping-api
```

Run the migrations before each new version starts. `GET /health` answers `{"status":"ok"}` when the app is up.
