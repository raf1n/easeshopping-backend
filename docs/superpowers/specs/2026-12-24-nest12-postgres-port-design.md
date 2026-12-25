# NestJS 12 and PostgreSQL port: design

Date: 2026-12-24
Branch: `feat/nest12-postgres`
Status: approved 2026-12-25

## Intent

Port the existing e-commerce API from NestJS 11 on Express with MongoDB to NestJS 12 on `NodeAdapter` with PostgreSQL through TypeORM. The serious security problems are fixed on the way. The Next.js frontends change to match during their own upgrade, which follows this one (decided 2026-12-25).

The project was built by a team. This port is a solo upgrade for a portfolio, so the history should clearly show what changed from the `v1-team` tag.

## Goals

- NestJS 12, `@nestjs/platform-node`, `@nestjs/typeorm` 12, TypeORM 1.x, `pg` 8, TypeScript 6.
- MongoDB and Mongoose fully removed.
- Same URLs and the same data for every endpoint the frontends call, except for the changes listed under "Deliberate behaviour changes".
- Login, permissions, checkout and payment are safe.
- Tests cover the main journeys against a real PostgreSQL database.

## Non-goals

- The v2 API, queues, caching and other new features in `LEGACY_BACKEND_SRS.md`.
- Upgrading or redesigning the frontends. That is a separate project, and "Frontend changes" lists what it must include.
- Importing existing MongoDB data. Sample data replaces it.
- Moving the application's own code to ES modules. Nest 12 supports CommonJS applications.

## This would be a failure if

- A frontend page breaks because a response changed shape without being listed here.
- The database schema depends on TypeORM `synchronize`.
- Team history or credit is lost.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Port in place, keeping the API contract (chosen)** | Frontends keep working and the before/after comparison is clear. Some awkward legacy routes stay. |
| Rebuild to the SRS with a v2 API | Cleaner result, but much larger, and both frontends must change with it. |
| Upgrade Nest first and keep MongoDB | Smallest step, but does not deliver PostgreSQL. |

Rafin chose the stack, the port, and working in this repository on a new branch.

## Current state

- 28 Mongoose schemas and 40 aggregation pipelines, mostly joins from one slug to another.
- Slugs identify records throughout the API.
- `v1-team` marks the original version. The next commit is a checkpoint of an unfinished NestJS 11 and Mongoose 9 upgrade, which has not been built or tested.

### Security problems found

1. **Account takeover.** Login verifies that a Google, Facebook or Firebase token is valid, but then uses the email sent in the request body. Anyone with a valid token can log in as another user.
2. **Self-assigned admin.** The seller/admin login creates or updates a user from the request body, including `role`.
3. **Unprotected endpoints.** No active route guard was found. The only `AuthGuard` use is commented out.
4. **Tokens that effectively never expire.** They are issued for 3,000,000 hours, and the JWT strategy ignores expiry.
5. **Forged payments.** The success callback marks an order as paid without checking with SSLCommerz.
6. **Trusted prices.** The total charged comes from the browser.
7. **Committed credentials.** A Firebase private key and a Mailgun API key are hard-coded. The Firebase key is on GitHub.

## Design

### Application

- `main.ts` starts Nest with `NodeAdapter` and `maxParamLength: 255`.
- `ValidationPipe` uses `whitelist: true`, so fields missing from a DTO are dropped. DTOs must first be completed to cover every field the frontends send.
- CORS allows only the origins in `CORS_ORIGINS`.
- Environment variables are validated at startup. A missing required value stops the app with a clear message.
- File uploads import `FileInterceptor` from `@nestjs/platform-node`, with a size limit and CSV-only check.
- Jest 30 stays, running on Node 24.9 or later.
- `package-lock.json` is removed from `.gitignore` and committed. The repository currently has no lockfile.

`NodeAdapter` matches routes by specificity and paths by exact case. The legacy controllers also contain routes that can never be reached because an earlier route has the same pattern, such as `GET /addresses/:email` and `GET /addresses/:id`. Keep the one that answers today and remove the other.

### Database

- Local PostgreSQL runs through Docker Compose, with a separate test database.
- The schema is created only by TypeORM migrations. `synchronize` is off everywhere.
- Every table has a UUID primary key, `created_at` and `updated_at`.
- The API exposes the key as `id`, and the dates as `createdAt` and `updatedAt`. `__v` is dropped.
- Slugs are unique, and stay the public identifiers.
- Relationships use foreign keys to the unique slug columns. The SRS suggests UUID foreign keys. Slugs are used here because the whole API contract passes slugs, which avoids a lookup on every write.
- Money uses `numeric(12,2)` and is returned as a JSON number.
- Embedded objects with no queries of their own (`address`, `shop`, image lists) use `jsonb`.
- Date fields the frontends treat as text, such as coupon expiry, keep their current format in the API.

Additional rules:

| Table | Rule |
|---|---|
| `users` | Email is unique, compared without case |
| `cart_items`, `wishlist_items` | One row per user and product |
| `products` | `stock >= 0` |
| `coupons` | Code is unique |
| `orders` | `transaction_id` is unique |
| `order_items` | New table replacing the `product_list` array. Stores the product as it was when ordered |

The API returns order items as `productList`. Deleting a product removes it from carts and wishlists, but never changes past orders.

Search uses case-insensitive matching with user input escaped. Sort fields come from an allowlist per endpoint, and page size has a maximum.

### Login and permissions

- Email and password is the only login method. On 2026-12-25 Rafin removed Google and Facebook login, and then Firebase itself. Accounts now live in this database, built on `@nestjs/authentication`. Firebase passwords do not carry over.
- Sign-up, login, email verification, password links, token renewal and logout are API routes. Emailed links work once: 24 hours to verify an address, 1 hour to choose a password. New admins and approved sellers get such a link for their first password.
- An access token works for 15 minutes. A refresh token renews it, works once, and using it twice ends the session. Changing or resetting a password ends the user's other sessions.
- Passwords are stored as scrypt hashes in their own table, which no response reads. Answers do not reveal whether an address has an account. Login and email routes are rate-limited.
- New accounts are always `buyer`. `role` and `status` in a sign-up body are ignored.
- Sellers become active through admin approval. Only admins create admins. The first admin comes from a seed command that reads `SEED_ADMIN_EMAIL`.
- All routes require login unless marked public. Role checks and ownership checks sit on top.

| Access | Routes |
|---|---|
| Public | Login, sign-up, browsing the catalogue, blogs, banners, SEO, published reviews, newsletter sign-up, payment callbacks |
| Customer | Own profile, addresses, cart, wishlist, orders, reviews and reports |
| Seller | Own products, inventory, withdrawals, and the parts of orders that contain their products |
| Admin | Everything else, including moderation, coupons, content and user management |

Where a request names a user (such as `user_slug`), it must match the logged-in user unless the caller is an admin.

### Checkout

One service handles all payment methods:

1. Load products and prices from the database.
2. Using the same offer-price rules as the storefront cart, calculate the subtotal, coupon discount, shipping and total on the server. Shipping is a configured flat rate, 50 by default to match the storefront. If the browser's total differs, return `409` so the customer can review the new price.
3. In one transaction, reduce stock only where enough is available, then save the order, its items and the inventory records. If any product is short, nothing is saved.
4. For online payment, start the SSLCommerz session after the transaction commits. If that fails, cancel the order, return the stock and answer `502`.
5. Cancel online orders that are still unpaid after one hour, and return their stock. A payment that arrives later is kept for an admin to resolve.

The coupon must be active, unexpired, within its usage limit and above its minimum purchase. It works until the end of its last day in Bangladesh. The response is `{ order, paymentUrl }`.

bKash has no payment verification today. Its orders are saved as `pending`, and an admin confirms payment.

### Payment callbacks

- The success callback and a new `POST /orders/payment/ipn` route validate the payment through SSLCommerz. Transaction ID, amount and currency must match the order.
- Requests go through `sslcommerz-lts`, the official package. The gateway class adds what it lacks: a time limit, encoding, and errors that never log the store password. `package.json` overrides its outdated `form-data` and `node-fetch`.
- Repeated callbacks have no further effect.
- Fail and cancel callbacks are unauthenticated, so they only act on orders that are still `pending`. The order is marked `cancelled` and its stock is returned.
- If a valid payment arrives for a cancelled order, it is recorded and logged for an admin to resolve. It is not silently dropped.
- Redirects use `FRONTEND_URL` instead of a fixed `localhost` address.

### Credentials and packages

- Email settings move to environment variables. `.env.example` lists the names without values.
- Moving them does not remove them from Git history, so the exposed keys must be replaced.
- `request` is replaced with built-in `fetch`, and `mailgun-js` with `nodemailer`, which sends through Brevo's SMTP server.
- `xlsx` is removed. The backend only mentions it in a comment.

## Deliberate behaviour changes

| Change | Effect |
|---|---|
| Protected routes need a token | `401` or `403` without one |
| Browser prices are not trusted | `409` when the total differs |
| Orders cannot exceed stock | `409` instead of negative stock |
| Failed online orders are kept as `cancelled` | They were deleted before |
| Email, coupon code, cart and wishlist duplicates | Rejected or merged instead of stored twice |
| Creating a record returns the record | Some routes returned only a message before |
| A missing record answers `404` | Some routes answered with nothing before |
| Products that are hidden, not approved or from a blocked seller | Only their seller and admins can open them |
| `_id` becomes `id`, a UUID. `__v` is gone | The frontends need the new name |
| All JSON fields and query parameters are camelCase | `cat_slug` becomes `catSlug`, `access_token` becomes `accessToken`, and so on. In stock reports, `_id` becomes `type`. The frontends need the new names |

## Frontend changes

These belong to the frontend upgrade project. The current frontends do not work with this backend until then:

- Use the camelCase names, ideally through types generated from `openapi.json`.
- Remove the Google login button and the unused social login code.
- Send the saved access token from the shared API helper, and from any call that bypasses it.
- Send the user to login on `401`.
- In the storefront checkout, show a clear message on `409`.
- Send the coupon code with the order. Today only the already discounted total is sent, so the server cannot check the coupon.
- In the admin frontend, move the three hard-coded `localhost` calls (category toggle, subcategory toggle, brand edit) to the shared API helper.

The backend and the upgraded frontends must be released together.

## Production changes

Added on 2026-12-25, after the final review, at Rafin's request.

- **Withdrawals.** A seller's balance is what they sold through completed orders, minus withdrawals that are pending or paid. A request above the balance is refused. An admin marks each request `paid` or `rejected`, and sends the money outside this system. The method's charge is a percentage. The shop, not the seller, pays for coupons, and takes no commission.
- **Payments that need a decision.** Money for a closed or already paid order is listed for admins, who mark it `refunded` or `resolved`.
- **Lists that grow** answer `{ items, total }`, 20 at a time and at most 100. Short lists that admins write by hand, such as categories, stay whole.
- **Seller applications** have their own table and routes, so that an application cannot claim someone's email address.
- **Approval again.** When a seller changes the name, description, images or category of an approved product, it waits for approval again.
- **Unpaid online orders** close after an hour, unless the gateway knows of a payment.
- **Database rules.** Statuses and money columns have checks. Records that explain money, such as orders, payments and withdrawals, keep the accounts they belong to from being deleted.
- **Running it.** Security headers, one JSON log record per line with a request ID, limits on slow queries, and a health check that includes the database.

## Order of work

1. Nest 12, TypeScript 6 and `NodeAdapter`, with a passing build.
2. PostgreSQL, configuration, migrations and test setup.
3. Users, login and permissions.
4. Catalogue: categories, brands, products, inventory and CSV import.
5. Cart, wishlist, addresses and coupons.
6. Checkout, orders and payments.
7. Reviews, reports, seller finance and content modules.
8. Dashboard and home page queries.
9. Remove MongoDB. Add sample data.
10. Full journey checks through the API, deployment and README.

Modules not yet ported are disconnected from the app on this branch until their step, so MongoDB and PostgreSQL never run side by side. Nothing merges to `main` until step 10 is complete.

## Testing

- Record expected response shapes from the legacy code and the frontend types before porting each module.
- Integration tests run through the real app and a real PostgreSQL test database. SSLCommerz and email are faked.
- Replace generated "should be defined" tests with tests of behaviour.
- Required cases:
  - logging in with one person's token and another's email
  - trying to become an admin through login
  - reading or changing another user's data
  - two customers buying the last item at the same time
  - a changed price or total
  - forged, repeated and late payment callbacks
- Final check: run the customer, seller and admin journeys through the API. The browser check belongs to the frontend upgrade.

## Deployment

The current `vercel.json` builds `src/main.ts` directly. Whether that works with `NodeAdapter` is unverified and is tested in step 10. If it does not, the API ships as a Docker container to a host that supports long-running Node processes.

## Folders

`src/modules` groups the features by domain: `accounts`, `catalog`, `sales`, `sellers`, `feedback`, `content`, `site` and `mail`. Each domain has one module that loads its features.

## Left to the builder

File layout inside a feature, entity and test helper structure, index details beyond those listed, and exact package versions within the majors above.
