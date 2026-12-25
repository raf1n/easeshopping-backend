# NestJS 12 and PostgreSQL Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the e-commerce API to NestJS 12, `NodeAdapter` and PostgreSQL, and fix its serious security problems. The Next.js frontends follow in their own project.

**Architecture:** One Nest application, one TypeORM `DataSource`, and a schema created only by migrations. Global guards deny by default, and routes opt out with `@Public()`. Checkout and payment changes run in database transactions. Outside services sit behind injectable classes, so tests can fake them.

**Tech Stack:** Node 24.9+, TypeScript 6, NestJS 12, `@nestjs/platform-node`, `@nestjs/typeorm` 12, TypeORM 1.x, `pg` 8, PostgreSQL 17, Jest 30.

**Spec:** `docs/superpowers/specs/2026-12-24-nest12-postgres-port-design.md`

**Legacy reference:** read original behaviour with `git show v1-team:<path>`. The frontends are sibling repositories: `../ecommerce-nextjs-frontend` (storefront) and `../ecommerce-nextjs-admin-frontend` (admin).

## Global Constraints

- Backend work happens on `feat/nest12-postgres`. Do not push, merge or edit `main`.
- Keep the application CommonJS. TypeORM `synchronize` is `false` everywhere.
- Every table has a UUID primary key named `id`, plus `createdAt` and `updatedAt`. No `__v`.
- Money is `numeric(12,2)` in the database and a JSON number in responses.
- Slugs stay the public identifiers. Create them with the existing `UtilSlug.getUniqueId()`.
- Every route needs login unless marked `@Public()`.
- Keep URLs and success messages unless this plan or the spec changes them.
- All JSON fields, query parameters, entities and variables use camelCase (decided 2026-12-25, after Task 7): `cat_slug` is `catSlug` and `access_token` is `accessToken`. Test snippets below that were written earlier still show snake_case; read them as camelCase. Only URLs, table and column names, status values and fields of outside services keep underscores.
- Never log tokens, credentials, request bodies or payment responses. Remove legacy `console.log` calls as each file is ported.
- Never commit a real secret. `.env` stays ignored.
- Escape `%`, `_` and `\` in search input before using `ILIKE`. Sort columns come from an allowlist.
- Every route has an OpenAPI `operationId`, a request DTO and a typed response. The frontends will generate RTK Query hooks from this document later.
- Every task ends with `npm run build`, `npm test` and `npm run test:e2e` passing.

## Review Focus

1. **A new customer signs up by email.** The storefront calls login before the address is verified, and undoes the sign-up if it receives an error. Expect a normal response with a null token. (Task 4)
2. **A form sends `""` for an optional subcategory or brand.** Expect it to be saved as no value, not rejected by a foreign key. (Task 6)
3. **A page loads directly in the browser.** Page guards call the API from the Next.js server, where the browser's cookie helper has no token. Expect the user to stay signed in. (Tasks 13 and 14)
4. **An admin declines an order, then saves it again.** Expect stock to be returned exactly once. (Task 9)
5. **Two orders contain the same products in opposite order.** Expect both to finish without a deadlock. (Task 8)

## Decisions made while planning

| Decision | Reason |
|---|---|
| Unported modules are excluded from the build and deleted as they are replaced | Lets MongoDB packages go in Task 1 |
| Placeholder routes that return "This action returns..." are removed | They do nothing |
| The `seller` and `payments` controllers are removed | Neither frontend calls them. Sellers live in `users`. `payments` stays as a table |
| Deleting a category or user that products or orders depend on returns `409` | Protects order history |
| `declined` and `cancelled` are final order statuses | Lets stock be returned exactly once |
| A seller's order total multiplies price by quantity | The legacy total ignored quantity |
| Reviews need a purchase, with one review per ordered product | The storefront only offers reviews from an order page, but the API accepted them from anyone |
| Withdrawal amounts must be within the chosen method's minimum and maximum | The limits were stored but not enforced |
| OpenAPI documentation is included | Approved after the design. It lets the later Next.js upgrade generate RTK Query hooks |
| Google and Facebook login are removed (decided 2026-12-25, after Task 4). `IdentityVerifier.verifiedEmail(token)` replaces `verify(tokenType, token)`, and `tokenType` is gone from requests and the database. The frontend upgrade removes the Google button and the unused social login code | Requested by Rafin. Email and password is enough |
| Email goes through Nodemailer and Brevo's SMTP server instead of Mailgun (decided 2026-12-25) | Requested by Rafin |
| Newsletter emails go out one recipient at a time | Legacy put every subscriber's address in one `To` field |

## File Structure

```
src/
  main.ts  app.module.ts  app.setup.ts
  config/env.ts
  common/{decorators,dto,entities,filters,guards,utils}/   only code used by several features
  database/{data-source.ts, entities.ts, naming.strategy.ts, migrations/, seeds/}
  openapi/{openapi.ts, export.ts}
  modules/<feature>/
    <feature>.module.ts  <feature>.controller.ts  <feature>.service.ts
    dto/  entities/
test/{jest-e2e.json, support/, *.e2e-spec.ts}
```

- Each feature owns its entity, DTOs, service and controller. Folder names use kebab-case.
- Controllers handle HTTP only. Services hold the rules. TypeORM repositories are used directly, with no extra repository layer.
- Split a service only when it has two clear jobs, as orders does. Add an abstraction only when a second use exists, or when tests must replace an outside service.
- Where a later task says `src/entities/`, `src/common/list-query.ts` or `src/common/errors.filter.ts`, use this structure instead.

---

### Task 1: NestJS 12 on NodeAdapter

**Files:**
- Modify: `package.json`, `.gitignore`, `tsconfig.json`, `tsconfig.build.json`, `src/main.ts`, `src/app.module.ts`
- Create: `src/app.setup.ts`, `src/config/env.ts`, `src/common/errors.filter.ts`, `src/health.controller.ts`, `.env.example`, `test/jest-e2e.json`, `test/platform.e2e-spec.ts`
- Delete: every generated `src/**/*.spec.ts`, `src/app.service.ts`, `src/app.controller.ts`

**Interfaces:**
- Produces: `configureApp(app: NestNodeApplication): void`, `createAdapter(): NodeAdapter`, `validateEnv(raw: Record<string, unknown>): Env`

- [ ] **Step 1: Update packages.** Remove `@nestjs/mongoose`, `mongoose`, `@nestjs/platform-express`, `request`, `@types/request`, `xlsx`, `mailgun-js`, `@types/mailgun-js`, `passport`, `passport-jwt`, `passport-local`, `@nestjs/passport`, their types, and `@types/express`. Move all `@nestjs/*` packages to 12 and TypeScript to 6. Add `@nestjs/platform-node`, `zod` and `mailgun.js`.
- [ ] **Step 2: Track the lockfile.** Remove `package-lock.json` from `.gitignore`. Add `"engines": { "node": ">=24.9" }`. Add `--passWithNoTests` to the `test` script until Task 2 adds the first unit test.
- [ ] **Step 3: Update `tsconfig.json`.** Set `module` and `moduleResolution` to `nodenext`, `target` to `es2023`, `strict` to `false`, `types` to `["node", "jest"]`, and remove `baseUrl`. `package.json` has no `type` field, so output stays CommonJS. In `tsconfig.build.json`, exclude `test`, `src/modules/**`, `src/schemas/**` and `src/utils/{ServiceHandler,TokenVerifier}.ts`. Later tasks remove exclusions as they port files.
- [ ] **Step 4: Write the failing tests** in `test/platform.e2e-spec.ts`:

```ts
it('answers a health check on NodeAdapter', async () => {
  const res = await app.inject({ method: 'GET', url: '/health' });
  expect(res.statusCode).toBe(200);
  expect(res.json()).toEqual({ status: 'ok' });
  expect(app.getHttpAdapter().constructor.name).toBe('NodeAdapter');
});
it('allows only configured origins', async () => {
  const from = (origin: string) => app.inject({ method: 'GET', url: '/health', headers: { origin } });
  expect((await from('http://localhost:3000')).headers['access-control-allow-origin']).toBe('http://localhost:3000');
  expect((await from('https://evil.example')).headers['access-control-allow-origin']).toBeUndefined();
});
it('refuses to start without a JWT secret', () => {
  expect(() => validateEnv({ ...validEnv, JWT_SECRET_KEY: '' })).toThrow(/JWT_SECRET_KEY/);
});
```

- [ ] **Step 5: Run** `npm run test:e2e -- platform`. Expected: FAIL, because `validateEnv` and `/health` do not exist.
- [ ] **Step 6: Implement.**
  - `createAdapter()` returns `new NodeAdapter({ maxParamLength: 255 })`.
  - `configureApp` adds `ValidationPipe({ whitelist: true, transform: true })`, CORS from `CORS_ORIGINS` (comma-separated) and the error filter. Both `main.ts` and the tests call it.
  - The error filter keeps Nest's `{ statusCode, message, error }` body. It maps PostgreSQL `23505` and `23503` to `409`, and unknown errors to `500` with a generic message.
  - Required environment values: `DATABASE_URL`, `JWT_SECRET_KEY` (at least 32 characters), `CORS_ORIGINS`, `API_URL`, `FRONTEND_URL`, `STORE_ID`, `STORE_PASSWORD`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
  - Defaults and optional values: `PORT` (8000), `SHIPPING_FLAT_RATE` (50), `SSLCOMMERZ_LIVE` (false), `SMTP_HOST` (`smtp-relay.brevo.com`), `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `SEED_ADMIN_EMAIL`.
- [ ] **Step 7: Add OpenAPI.** Install `@nestjs/swagger`. `src/openapi.ts` exports `buildOpenApi(app): OpenAPIObject`, with bearer authentication and `operationId` set to `<controller>_<method>`. Serve it at `/docs` and `/docs-json` unless `NODE_ENV=production`. Add `npm run openapi:export`, which writes `openapi.json`. Test that `/docs-json` lists `/health` and that every `operationId` is unique.
- [ ] **Step 8: Run** `npm run build && npm run test:e2e -- platform`. Expected: build succeeds, 4 tests pass.
- [ ] **Step 9: Commit** `feat: run on NestJS 12 with NodeAdapter`.

---

### Task 2: PostgreSQL connection and test harness

**Files:**
- Create: `docker-compose.yml`, `docker/init-test-db.sql`, `src/database/{data-source,naming.strategy,base.entity,numeric.transformer}.ts`, `src/common/list-query.ts`, `src/common/list-query.spec.ts`, `test/support/{app,db}.ts`, `test/database.e2e-spec.ts`
- Modify: `package.json`, `src/app.module.ts`

**Interfaces:**
- Produces:
  - `abstract class BaseEntity { id: string; createdAt: Date; updatedAt: Date }`
  - `numeric: ValueTransformer`
  - `applySearch(qb, column: string, search?: string): void`
  - `applySort(qb, allowed: Record<string, string>, sortBy?: string, sortType?: string): void`
  - `pageOf(query, max = 100): { skip: number; take: number }`, where pages start at 0
  - `createTestApp(overrides?): Promise<NestNodeApplication>` and `resetDb(app): Promise<void>`

- [ ] **Step 1: Write the failing tests:**

```ts
it('escapes wildcards in search text', () => {
  expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
});
it('ignores sort columns that are not allowed', () => {
  applySort(qb, { price: 'p.price' }, 'price; drop table users', 'asc');
  expect(qb.orderBy).toHaveBeenCalledWith('p.price', 'ASC');
});
it('caps page size', () => {
  expect(pageOf({ page: '2', limit: '5000' })).toEqual({ skip: 200, take: 100 });
});
it('connects with synchronize off', () => {
  expect(app.get(DataSource).options.synchronize).toBe(false);
});
```

- [ ] **Step 2: Run** `npm test && npm run test:e2e -- database`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** `docker-compose.yml` runs `postgres:17` with databases `easeshopping` and `easeshopping_test`. The naming strategy converts names to snake case, and `id` defaults to `gen_random_uuid()`. An unknown sort falls back to the first allowed column, and an unknown direction to descending. `resetDb` refuses to run unless the database name ends in `_test`, then truncates every table.
- [ ] **Step 4: Add scripts** `db:up`, `migration:generate`, `migration:run`, `migration:revert`, and `test:e2e` with `--runInBand`.
- [ ] **Step 5: Run** `npm run db:up`, then Step 2 again. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add PostgreSQL connection and test harness`.

---

### Task 3: Entities and first migration

**Files:**
- Create: `src/entities/*.entity.ts`, `src/entities/index.ts`, `src/database/migrations/*-initial-schema.ts`, `test/schema.e2e-spec.ts`, `test/support/factories.ts`
- Delete: `src/schemas/`

**Interfaces:**
- Produces: entities `User, Address, Category, SubCategory, Brand, Product, Inventory, CartItem, WishlistItem, Coupon, Order, OrderItem, Payment, Review, ReportedItem, WithdrawMethod, Withdraw, BlogCategory, Blog, BlogComment, Slider, Advertisement, FlashSale, PopularCategory, FeaturedCategory, MegaCategory, Seo, Subscriber`, plus factories `makeUser`, `makeCategory`, `makeProduct` and `makeCoupon`.

Fields match the legacy Mongoose schemas in name and meaning, with these rules:

| Entity | Rules |
|---|---|
| User | Unique index on `lower(email)`. `role` is `buyer`, `seller` or `admin`. `status` defaults to `active`. `address` and `shop` are `jsonb` |
| Product | `catSlug` references a category and restricts deletion. `subCatSlug` and `brandSlug` become null on deletion. `seller_slug` references a user and restricts. `CHECK (stock >= 0)`. `imageURL` is `jsonb`. Index the foreign keys and `status` |
| CartItem | Unique `(user_slug, product_slug)`. `quantity > 0`. Cascades from user and product |
| WishlistItem | Only `wishlist_slug`, `user_slug` and `product_slug`. Unique per user and product. Cascades |
| Coupon | Unique `lower(code)`. `discount` is `jsonb` `{ role, value }`. `apply_qty` defaults to 0 |
| Order | Unique `transaction_id`. `user_slug` restricts. Adds `coupon_slug` and `stock_released boolean default false` |
| OrderItem | Order cascades. `product_slug` becomes null on deletion. Has `seller_slug`, `quantity`, `unit_price` and `snapshot jsonb` |
| Payment | `order_slug`, `user_slug`, `payment_method`, `transaction_id`, `val_id` (unique when set), `amount`, `currency`, `status`, `note` |
| Review, ReportedItem | Cascade from product and user. A review's `order_slug` becomes null on deletion. `rating` is 1 to 5 |
| Popular, Featured, Mega, FlashSale | Cascade from category or product. FlashSale's `product_slug` is nullable, because its content row has no product |
| SubCategory | `cat_slug` restricts |

- [ ] **Step 1: Write the failing tests:**

```ts
it('rejects negative stock', async () => {
  const p = await makeProduct(ds, { stock: 1 });
  await expect(ds.query('UPDATE products SET stock = -1 WHERE slug = $1', [p.slug])).rejects.toMatchObject({ code: '23514' });
});
it('treats emails as equal regardless of case', async () => {
  await makeUser(ds, { email: 'a@example.com' });
  await expect(makeUser(ds, { email: 'A@Example.com' })).rejects.toMatchObject({ code: '23505' });
});
it('returns money as a number', async () => {
  const p = await makeProduct(ds, { price: 19.99 });
  expect((await ds.getRepository(Product).findOneByOrFail({ slug: p.slug })).price).toBe(19.99);
});
it('has no difference between entities and migrations', async () => {
  expect((await ds.driver.createSchemaBuilder().log()).upQueries).toHaveLength(0);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- schema`. Expected: FAIL, entities not found.
- [ ] **Step 3: Implement** the entities, then generate the migration. Write the `lower(...)` indexes by hand and mark them so TypeORM does not drop them.
- [ ] **Step 4: Check** `npm run migration:run && npm run migration:revert && npm run migration:run`. Expected: all succeed.
- [ ] **Step 5: Run** Step 2 again. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add PostgreSQL schema`.

---

### Task 4: Login and permissions

**Files:**
- Create: `src/modules/auth/{auth.module,auth.controller,auth.service,identity-verifier,auth.guard,roles.guard,decorators,ownership}.ts`, `src/modules/auth/identity-verifier.spec.ts`, `test/auth.e2e-spec.ts`, `test/support/auth.ts`
- Delete: legacy `src/modules/auth/*`, `src/utils/TokenVerifier.ts`

**Interfaces:**
- Produces:
  - `IdentityVerifier.verify(tokenType: 'google' | 'facebook' | 'email', token: string): Promise<{ email: string } | null>`
  - `type AuthUser = { slug: string; email: string; role: 'buyer' | 'seller' | 'admin' }`
  - Decorators `@Public()`, `@Roles(...roles)` and `@CurrentUser()`
  - `assertSelfOrAdmin(user: AuthUser, owner: { slug?: string; email?: string }): void`, which throws `403`
  - Test helpers `loginAs(app, user): { authorization: string }` and `FakeIdentityVerifier`
- Routes: `POST /users/login` and `POST /users/seller/login`, both public.

- [ ] **Step 1: Write the failing tests:**

```ts
it('uses the email from the token, not the body', async () => {
  await makeUser(ds, { email: 'victim@example.com' });
  identity.accept('t1', 'attacker@example.com');
  const res = await login({ token: 't1', tokenType: 'google', email: 'victim@example.com' });
  expect(res.json().email).toBe('attacker@example.com');
});
it('ignores role and status sent by a new customer', async () => {
  identity.accept('t2', 'new@example.com');
  const res = await login({ token: 't2', tokenType: 'google', role: 'admin', status: 'x' });
  expect(res.json().role).toBe('buyer');
});
it('does not create or promote users through seller login', async () => {
  identity.accept('t3', 'nobody@example.com');
  const res = await sellerLogin({ token: 't3', tokenType: 'email', role: 'admin' });
  expect(res.json()).toMatchObject({ access_token: null, role: null });
  expect(await users.countBy({ email: 'nobody@example.com' })).toBe(0);
});
it('answers an unverified sign-up without an error', async () => {
  const res = await login({ token: 'unverified', tokenType: 'email', email: 'n@example.com' });
  expect(res.statusCode).toBe(201);
  expect(res.json()).toMatchObject({ slug: null, access_token: null, role: null });
});
it('rejects expired tokens, deleted users and inactive users', async () => {
  for (const headers of [expired, deletedUser, inactiveUser])
    expect((await app.inject({ url: '/test/private', headers })).statusCode).toBe(401);
});
it('requires login on routes that are not public', async () => {
  expect((await app.inject({ url: '/test/private' })).statusCode).toBe(401);
});
```

- [ ] **Step 2: Add verifier unit tests** with a faked `fetch`. Each case returns `null`: a Google token whose `aud` is not `GOOGLE_CLIENT_ID`, a Google token with an unverified email, a Facebook token whose `app_id` is not `FACEBOOK_APP_ID`, a Facebook profile without an email, a Firebase token with `email_verified: false`, and a provider timeout.
- [ ] **Step 3: Run** `npm test -- identity && npm run test:e2e -- auth`. Expected: FAIL, modules not found.
- [ ] **Step 4: Implement.**
  - Google: `https://oauth2.googleapis.com/tokeninfo?access_token=`. Facebook: `/debug_token`, then `/me?fields=email`. Firebase: `verifyIdToken`. Use a 5-second timeout.
  - Login returns the legacy shape: `slug, access_token, userId, role, email, avatar, fullName, phone, address`.
  - The first verified customer login creates a `buyer`, taking only `fullName` and `avatar` from the body.
  - An admin or seller using customer login gets their `role` with a null token, and so does a buyer using seller login. The frontends depend on this. Inactive accounts also get a null token.
  - Tokens last 7 days and hold only the user's `id`. The guard loads the user on each request, so role changes and blocks apply at once.
- [ ] **Step 5: Run** Step 3 again. Expected: PASS.
- [ ] **Step 6: Commit** `feat: secure login and add role guards`.

---

### Task 5: Users

**Files:**
- Modify: `src/modules/users/*`
- Create: `test/users.e2e-spec.ts`

**Interfaces:**
- Consumes: Task 4 decorators, `assertSelfOrAdmin`
- Produces: `toPublicSeller(user: User)` and `toReviewer(user: User): { slug; fullName; avatar }`

| Route | Access |
|---|---|
| `GET /users/sellers` | Public for `status=active`, using `toPublicSeller`. Other statuses: admin |
| `GET /users/sellerWithProducts/:slug` | Public, using `toPublicSeller`, active products only |
| `POST /users/seller_apply` | Logged in |
| `GET /users/:email`, `GET /users/seller/:email`, `GET /users/private/:slug`, `PATCH /users/update-profile-info`, `PATCH /users/profile/:email` | Self or admin |
| `PATCH /users/shop/:email` | That seller or admin |
| Everything else | Admin |

- [ ] **Step 1: Write the failing tests:**

```ts
it('stops a customer reading another customer', async () => {
  expect((await get(`/users/private/${bob.slug}`, alice)).statusCode).toBe(403);
  expect((await get(`/users/private/${alice.slug}`, alice)).statusCode).toBe(200);
});
it('hides private fields from the public seller list', async () => {
  const [s] = (await get('/users/sellers?status=active')).json();
  for (const key of ['user_email', 'tokenType', 'address']) expect(s).not.toHaveProperty(key);
});
it('always files seller applications as inactive', async () => {
  await post('/users/seller_apply', { ...application, role: 'admin', status: 'active', user_email: 'x@y.z' }, alice);
  expect(await users.findOneBy({ email: application.email })).toMatchObject({ role: 'seller', status: 'inactive', user_email: alice.email });
});
it('keeps the shop rating when shop details change', async () => {
  const res = await patch(`/users/shop/${seller.email}`, shopBody, seller);
  expect(res.json().shop).toMatchObject({ rating: 4.5, greetings_message: 'Hello' });
});
it('updates a seller and their products together', async () => {
  await patch(`/users/edit-seller-status/${seller.slug}`, { status: 'inactive' }, admin);
  expect(await products.countBy({ seller_slug: seller.slug, status: 'active' })).toBe(0);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- users`. Expected: FAIL.
- [ ] **Step 3: Implement.** Merge shop updates into the existing `shop` object. Accept `greetings_message` and the legacy `geetings_message`, and store the first spelling. Never let an update create a user. Profile routes cannot change `role`, `status` or `email`. A second application with the same email returns the legacy text `already exists from  backend !`. `add_admin` always creates an active admin. Admins cannot delete themselves. In `deleteAdmin`, use the stored email, not the query, for the Firebase deletion.
- [ ] **Step 4: Run** Step 2 again. Expected: PASS. Remove `src/modules/users` from the build exclusions.
- [ ] **Step 5: Commit** `feat: port users to PostgreSQL`.

---

### Task 6: Catalogue and inventory

**Files:**
- Modify: `src/modules/{categories,sub-categories,brands,products,inventories,file-upload}/*`
- Create: `test/catalogue.e2e-spec.ts`, `test/inventory.e2e-spec.ts`

**Interfaces:**
- Produces: `ProductsService.findBySlugs(slugs: string[], manager?: EntityManager): Promise<Product[]>`

Public: `GET /categories`, `/categories/:slug`, `/sub-categories`, `/sub-categories/:slug`, `/brands/allbrands`, `/brands/:slug`, `/products`, `/products/filter`, `/products/filter-by-shop/:shopName`, `/products/:slug` and `/products/admin/related/:catSlug`. Sellers can create products, manage their own products and stock, and upload CSV files. Everything else is admin.

- [ ] **Step 1: Write the failing tests:**

```ts
it('stores blank optional references as null', async () => {
  const res = await post('/products', { ...product, subCatSlug: '', brandSlug: '' }, admin);
  expect(res.json()).toMatchObject({ message: 'success', data: { subCatSlug: null, brandSlug: null } });
});
it('filters with the storefront query format', async () => {
  const res = await get('/products/filter?search=&categories=%20phones%20laptops&sub_category=&brands=&highlight=isFeatured&min=0&max=500');
  expect(res.json()).toMatchObject({ count: 1, filteredProducts: [{ slug: featuredPhone.slug }] });
});
it('rejects an unknown highlight', async () => {
  expect((await get('/products/filter?highlight=price&min=0&max=9')).statusCode).toBe(400);
});
it('forces ownership and approval on seller products', async () => {
  const res = await post('/products', { ...product, seller_slug: other.slug, approvalStatus: 'approved', rating: 5 }, seller);
  expect(res.json().data).toMatchObject({ seller_slug: seller.slug, addedBy: 'seller', approvalStatus: 'pending', rating: 0 });
});
it("stops a seller editing another seller's product", async () => {
  expect((await patch(`/products/${otherProduct.slug}`, { price: 1 }, seller)).statusCode).toBe(403);
});
it('adds stock and its ledger entry together', async () => {
  await post('/inventories', { product_slug: p.slug, quantity: 5, type: 'stockIn' }, admin);
  expect((await stockOf(p))).toBe(15);
  expect(await inventory.countBy({ product_slug: p.slug })).toBe(1);
});
it('saves nothing when one CSV row is invalid', async () => {
  const res = await upload('/file-upload/upload', csvWithBadSecondRow, admin);
  expect(res.statusCode).toBe(400);
  expect(res.json().message).toContain('row 3');
  expect(await products.count()).toBe(before);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- catalogue inventory`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `GET /products` keeps its six lists: `featuredProducts, topProducts, popularProducts, bestProducts, newProducts, allProductData`. The first five no longer omit the ID.
  - Inventory lists keep `stockData: [{ _id: type, totalCount, all_data }]` for the last month (here `_id` is the movement type, which the admin frontend reads). A single product keeps `stockInData`.
  - Category and brand filters stay case-insensitive partial matches on slugs. Allowed highlights: `isTopProduct, isNewArrival, isBestProduct, isFeatured, isPopular`.
  - Manual stock entries accept only `stockIn` with a positive whole number.
  - CSV uploads use `FileInterceptor` from `@nestjs/platform-node`, accept `.csv` only, allow 2 MB, and save in one transaction. Row numbers count the header as row 1. Seller uploads follow the seller rules above.
- [ ] **Step 4: Run** Step 2 again. Expected: PASS. Remove these modules from the build exclusions.
- [ ] **Step 5: Commit** `feat: port catalogue and inventory`.

---

### Task 7: Cart, wishlist, addresses and coupons

**Files:**
- Modify: `src/modules/{cart,wishlist,addresses,coupon}/*`
- Create: `test/shopping.e2e-spec.ts`

**Interfaces:**
- Produces: `CouponService.findUsable(code: string, subtotalCents: number, manager: EntityManager): Promise<Coupon>`, which throws `409` with `Coupon is not valid for this order`

All cart, wishlist and address routes are self or admin. Coupon management is admin. `GET /coupon/apply/couponCode` needs login.

- [ ] **Step 1: Write the failing tests:**

```ts
it('returns cart rows as products with quantity and cart_slug', async () => {
  const [row] = (await get(`/cart?user_slug=${alice.slug}`, alice)).json();
  expect(row).toMatchObject({ slug: p.slug, productName: p.productName, quantity: 2, cart_slug: expect.any(String) });
});
it('merges a product added twice', async () => {
  await addToCart(p, 1); await addToCart(p, 2);
  expect((await cart(alice)).map((r) => r.quantity)).toEqual([3]);
});
it("blocks access to another user's cart", async () => {
  expect((await get(`/cart?user_slug=${bob.slug}`, alice)).statusCode).toBe(403);
  expect((await patch(`/cart?cart_slug=${bobRow.slug}`, { quantity: 9 }, alice)).statusCode).toBe(403);
});
it('shows current product details in the wishlist', async () => {
  await products.update({ slug: p.slug }, { price: 77 });
  const [w] = (await get(`/wishlist?user_slug=${alice.slug}`, alice)).json();
  expect(w).toMatchObject({ slug: p.slug, price: 77, user_slug: alice.slug });
});
it.each(['inactive', 'expired', 'usedUp', 'belowMinimum'])('refuses a coupon that is %s', async (kind) => {
  await expect(service.findUsable(coupons[kind].code, 10_000, ds.manager)).rejects.toMatchObject({ status: 409 });
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- shopping`. Expected: FAIL.
- [ ] **Step 3: Implement.** Wishlist responses keep `{ data, message: 'success-wishlist' }` on create, and adding a duplicate returns the existing row. A coupon is usable when it is `active`, `apply_qty < items_number`, the subtotal is at least `minimum_purchase`, and it has not expired. It expires at the end of its `expired_date`, as in the storefront's `CheckoutPage.tsx`.
- [ ] **Step 4: Run** Step 2 again. Expected: PASS. Remove these modules from the build exclusions.
- [ ] **Step 5: Commit** `feat: port cart, wishlist, addresses and coupons`.

---

### Task 8: Checkout

**Files:**
- Create: `src/modules/orders/{pricing,pricing.spec,checkout.service,order-status.service}.ts`, `src/modules/payments/sslcommerz.gateway.ts`, `test/checkout.e2e-spec.ts`
- Modify: `src/modules/orders/{orders.module,orders.controller}.ts`, `src/modules/orders/dto/create-order.dto.ts`

**Interfaces:**
- Consumes: `ProductsService.findBySlugs`, `CouponService.findUsable`
- Produces:
  - `priceOrder(lines: { priceCents; offerPriceCents; quantity }[], coupon: Coupon | null, shippingCents: number): { subTotalCents; discountCents; totalCents }`
  - `CheckoutService.placeOrder(user: AuthUser, dto: CreateOrderDto): Promise<{ data?: unknown; message: string }>`
  - `OrderStatusService.release(manager, orderSlug, status: 'cancelled' | 'declined'): Promise<boolean>`, which returns false if already released
  - `SslCommerzGateway.createSession(order, user): Promise<{ url: string } | null>` and `validate(valId): Promise<{ tranId; amount; currency; status } | null>`

- [ ] **Step 1: Write the failing pricing tests:**

```ts
it('uses the offer price when it is above zero', () => {
  expect(priceOrder([{ priceCents: 1000, offerPriceCents: 800, quantity: 2 }, { priceCents: 500, offerPriceCents: 0, quantity: 1 }], null, 5000))
    .toEqual({ subTotalCents: 2100, discountCents: 0, totalCents: 7100 });
});
it('rounds percentages and never discounts below zero', () => {
  expect(priceOrder(line(999), percent(33), 0).discountCents).toBe(330);
  expect(priceOrder(line(500), amount(99), 0)).toMatchObject({ discountCents: 500, totalCents: 0 });
});
```

- [ ] **Step 2: Write the failing checkout tests:**

```ts
it('places a cash order and records stock', async () => {
  const res = await checkout(alice, { payment_method: 'cod', items: [[p, 2]] });
  expect(res.json()).toMatchObject({ message: 'COD Order successful', data: { order_status: 'pending', shippingCost: 50 } });
  expect(await stockOf(p)).toBe(8);
});
it('refuses a changed total', async () => {
  const res = await checkout(alice, { items: [[p, 1]], total: 1 });
  expect(res.statusCode).toBe(409);
  expect(await orders.count()).toBe(0);
});
it('lets only one customer buy the last item', async () => {
  const codes = (await Promise.all([checkout(alice, last), checkout(bob, last)])).map((r) => r.statusCode).sort();
  expect(codes).toEqual([201, 409]);
  expect(await stockOf(p)).toBe(0);
});
it('handles the same products in opposite order', async () => {
  const rs = await Promise.all([checkout(alice, { items: [[a, 1], [b, 1]] }), checkout(bob, { items: [[b, 1], [a, 1]] })]);
  expect(rs.map((r) => r.statusCode)).toEqual([201, 201]);
});
it('returns stock when the payment page cannot be created', async () => {
  gateway.createSession.mockResolvedValue(null);
  const res = await checkout(alice, { payment_method: 'ssl', items: [[p, 2]] });
  expect(res.json().message).toBe('SSL Order Unsuccessful');
  expect(await stockOf(p)).toBe(10);
});
it('refuses a reused bKash transaction ID', async () => {
  await checkout(alice, bkash('TRX1'));
  expect((await checkout(bob, bkash('TRX1'))).statusCode).toBe(409);
});
```

- [ ] **Step 3: Run** `npm test -- pricing && npm run test:e2e -- checkout`. Expected: FAIL.
- [ ] **Step 4: Implement.**
  - The DTO takes `payment_method` (`ssl`, `cod`, `bKash`), `address`, `product_list` (1 to 100 rows with `slug` and whole-number `quantity`), `subTotal`, `total`, optional `coupon_code`, and `transaction_id` (required for bKash). Customer details come from the logged-in user. `user_phone` is accepted for the gateway.
  - Combine repeated product rows. Refuse inactive products with `409`. Calculate in whole cents. Refuse totals that differ by one cent or more.
  - Inside one transaction, sort products by slug, then run `UPDATE products SET stock = stock - $1 WHERE slug = $2 AND stock >= $1`. No updated row means `409` with `<productName> does not have enough stock`. Increase `apply_qty` with the same conditional pattern. Save the order, items and `stockOut` entries.
  - Call the gateway only after commit. If it fails or throws, call `release`.
  - `release` locks the order row, returns stock with `stockIn` entries, reduces `apply_qty`, and sets `stock_released`.
  - Messages: `COD Order successful`, `BKash Order successful`, and `SSL Order successful` with `data` set to the payment URL.
- [ ] **Step 5: Run** Step 3 again. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add transactional checkout`.

---

### Task 9: Payment callbacks and order management

**Files:**
- Create: `src/modules/orders/payment-callback.service.ts`, `test/payments.e2e-spec.ts`, `test/orders.e2e-spec.ts`
- Modify: `src/modules/orders/{orders.controller,orders.service}.ts`
- Delete: `src/modules/payments/payments.{controller,service,module}.ts` and its DTOs

**Interfaces:**
- Consumes: `SslCommerzGateway.validate`, `OrderStatusService.release`
- Produces: `PaymentCallbackService.confirm(transactionId: string, valId: string): Promise<'paid' | 'rejected' | 'late'>` and `abandon(transactionId: string): Promise<void>`

- [ ] **Step 1: Write the failing payment tests:**

```ts
it.each([
  ['no val_id', {}, undefined],
  ['wrong transaction', { val_id: 'v' }, { ...valid, tranId: 'other' }],
  ['wrong amount', { val_id: 'v' }, { ...valid, amount: 1 }],
  ['wrong currency', { val_id: 'v' }, { ...valid, currency: 'USD' }],
  ['failed status', { val_id: 'v' }, { ...valid, status: 'FAILED' }],
])('does not mark an order paid: %s', async (_name, body, result) => {
  gateway.validate.mockResolvedValue(result ?? null);
  const res = await callback('success', body);
  expect(res.headers.location).toBe(`${FRONTEND_URL}/checkout`);
  expect((await order()).payment_status).toBe('pending');
});
it('confirms once when success and IPN arrive together', async () => {
  await Promise.all([callback('success', { val_id: 'v' }), ipn({ tran_id, val_id: 'v' })]);
  expect((await order()).payment_status).toBe('success');
  expect(await payments.countBy({ transaction_id: tran_id })).toBe(1);
  expect(await cartCount(alice)).toBe(0);
});
it('ignores a fail callback after payment', async () => {
  await callback('success', { val_id: 'v' }); await callback('fail');
  expect(await order()).toMatchObject({ payment_status: 'success', order_status: 'pending' });
});
it('records a valid payment for a cancelled order', async () => {
  await callback('cancel'); await callback('success', { val_id: 'v' });
  expect((await order()).order_status).toBe('cancelled');
  expect(await payments.findOneBy({ val_id: 'v' })).toMatchObject({ status: 'needs_review' });
});
```

- [ ] **Step 2: Write the failing order tests:**

```ts
it('returns stock once when an order is declined twice', async () => {
  await patch(`/orders/${o.slug}`, { order_status: 'declined' }, admin);
  const again = await patch(`/orders/${o.slug}`, { order_status: 'declined' }, admin);
  expect(again.statusCode).toBe(200);
  expect(await stockOf(p)).toBe(10);
});
it('does not reopen a declined order', async () => {
  expect((await patch(`/orders/${declined.slug}`, { order_status: 'pending' }, admin)).statusCode).toBe(409);
});
it('shows a seller only their own items', async () => {
  const [o] = (await get(`/orders/seller_slug/${seller.slug}`, seller)).json();
  expect(o.product_list.every((i) => i.seller_slug === seller.slug)).toBe(true);
});
it('keeps order details after a product is deleted', async () => {
  await del(`/products/${p.slug}`, admin);
  expect((await get(`/orders/${o.slug}`, alice)).json().product_list[0].productName).toBe(p.productName);
});
```

- [ ] **Step 3: Run** `npm run test:e2e -- payments orders`. Expected: FAIL.
- [ ] **Step 4: Implement.**
  - Callback routes are public. Add `POST /orders/payment/ipn`, which reads `tran_id` and `val_id`. Accept gateway status `VALID` or `VALIDATED`. Validate before opening the transaction, then lock the order row.
  - A confirmed payment stores a `payments` row, sets `payment_status` to `success` and clears the cart. Success redirects to `FRONTEND_URL/payment_success`. All other outcomes redirect to `FRONTEND_URL/checkout`.
  - `abandon` acts only on `ssl` orders where both statuses are `pending`.
  - Order statuses: `pending, in_progress, delivered, completed, declined, cancelled`. Only `order_status` and `payment_status` can be changed, by admins.
  - Order access: customers see their own, sellers see orders containing their products, admins see all. Rebuild `product_list` from item snapshots plus `quantity`.
  - `GET /orders/admin` keeps `allOrdersData, allOrdersCount, filteredOrdersData, filteredOrdersCount` with `userData`. Seller views limit `userData` to name, email and phone.
  - Deleting orders is admin-only and allowed only when the order is `declined` or `cancelled`.
- [ ] **Step 5: Run** Step 3 again. Expected: PASS. Remove orders and payments from the build exclusions.
- [ ] **Step 6: Commit** `feat: verify payments and port order management`.

---

### Task 10: Reviews, reports and seller finance

**Files:**
- Modify: `src/modules/{reviews,reporteditems,withdraw_methods,withdraws}/*`
- Create: `test/reviews.e2e-spec.ts`, `test/seller-finance.e2e-spec.ts`
- Delete: `src/modules/seller/`

**Interfaces:**
- Consumes: `toReviewer`

- [ ] **Step 1: Write the failing tests:**

```ts
it('does not expose private reviewer details', async () => {
  const [r] = (await get(`/reviews/reviewProducts/${p.slug}`)).json();
  expect(Object.keys(r.user).sort()).toEqual(['avatar', 'fullName', 'slug']);
  expect(r.reviewProducts.slug).toBe(p.slug);
});
it('recalculates ratings when a review is added or deleted', async () => {
  await review(alice, p, 5); const second = await review(bob, p, 2);
  expect(await ratingOf(p)).toBe(3.5);
  await del(`/reviews/${second.slug}`, admin);
  expect(await ratingOf(p)).toBe(5);
});
it('requires a purchase and allows one review per order item', async () => {
  expect((await postReview(carol, p)).statusCode).toBe(403);
  await postReview(alice, p);
  expect((await postReview(alice, p)).statusCode).toBe(409);
});
it('keeps withdrawals inside the method limits', async () => {
  expect((await withdraw(seller, { method: m.slug, amount: m.max + 1 })).statusCode).toBe(400);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- reviews seller-finance`. Expected: FAIL.
- [ ] **Step 3: Implement.** Product reviews are public. Customers list and create their own. Sellers read reviews and reports for their products. Admins manage everything. `user_slug` and `seller_slug` come from the login and the product, not the body. Update product and shop ratings in the review's transaction. Joined names stay `reviewProducts`, `reportedProducts` and `user`. Withdraw methods are readable by sellers and managed by admins. Check what value `postWithdraw` sends as `method` in the admin frontend, and match on that.
- [ ] **Step 4: Run** Step 2 again. Expected: PASS. Remove these modules from the build exclusions.
- [ ] **Step 5: Commit** `feat: port reviews, reports and seller finance`.

---

### Task 11: Content, newsletter and home page

**Files:**
- Modify: `src/modules/{blogs,blog-category,blog_comments,slider,advertisements,flash_sale,seo,popular_categories,featured_categories,mega_menu_categories,subscriber,dashboard}/*`
- Create: `src/modules/home/*`, `src/modules/mail/mail.service.ts`, `test/{content,home,newsletter}.e2e-spec.ts`
- Delete: `src/modules/mailgun/`, `src/utils/ServiceHandler.ts`, `src/interfaces/SearchSortQuery.ts` if unused

**Interfaces:**
- Produces: `MailService.send(message: { to: string; subject: string; text: string }): Promise<void>`

Public reads: `/wo-user`, `/home`, `/blogs`, `/blogs/category`, `/blogs/:slug`, `/blogcategories/for-blog`, `/blog-comments/single-blog/:slug`, `/slider`, `/advertisements/home/:name`, `/flash-sale/user`, `/flash-sale/content/:name`, `/seo`, `/seo/:topic`, `/popular-categories`, `/featured-categories`, `/mega-menu-categories/header`, `/mega-menu-categories/:slug`. `POST /subscriber` is also public. Posting a comment needs login. `/with-user/:slug` is self or admin. Everything else is admin.

- [ ] **Step 1: Write the failing tests:**

```ts
it('returns every home page section', async () => {
  expect(Object.keys((await get('/home')).json()).sort()).toEqual(
    ['adOne', 'adTwo', 'featuredCategories', 'flashSale', 'popularCategories', 'sliderOne', 'sliderTwo', 'sliders']);
});
it('shows category changes without a restart', async () => {
  await get('/wo-user'); const c = await makeCategory(ds, {});
  expect((await get('/wo-user')).json().categories.map((x) => x.cat_slug)).toContain(c.cat_slug);
});
it('returns user, cart and wishlist only to their owner', async () => {
  expect((await get(`/with-user/${alice.slug}`, bob)).statusCode).toBe(403);
  expect((await get(`/with-user/${alice.slug}`, alice)).json()).toMatchObject({ user: { slug: alice.slug }, cart: [], wishlist: [] });
});
it('emails subscribers separately', async () => {
  await post('/subscriber/send-email', { subject: 'Hi', message: 'Sale' }, admin);
  expect(mail.send.mock.calls.map(([m]) => m.to).sort()).toEqual(['a@example.com', 'b@example.com']);
});
it('keeps dashboard figures for admins only', async () => {
  expect((await get('/dashboard?search=', seller)).statusCode).toBe(403);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- content home newsletter`. Expected: FAIL.
- [ ] **Step 3: Implement.** Keep the joined names `categoriesData` and `productsData`. The home page flash sale is the row named `flashcontnet`. Legacy cached categories, brands and subcategories at startup, so query them on each request. The dashboard keeps its 11 legacy keys. A duplicate newsletter email returns the existing subscriber. Without SMTP settings, sending returns `503` with `Email is not configured`. One failed recipient does not stop the rest.
- [ ] **Step 4: Compare routes.** Export `openapi.json` and commit it. Add a test that fails if any operation lacks a success response schema. Check every URL in both `src/API/EcommerceApi.ts` files against the running app's routes. Expected: none missing.
- [ ] **Step 5: Run** Step 2 again. Expected: PASS. The build exclusions now contain only `test`.
- [ ] **Step 6: Commit** `feat: port content, newsletter and home page`.

---

### Task 12: Sample data and MongoDB removal check

**Files:**
- Create: `src/database/seeds/{seed-admin,seed-demo}.ts`, `test/seed.e2e-spec.ts`
- Modify: `package.json`, `README.md`

- [ ] **Step 1: Write the failing test:**

```ts
it('can be run twice without duplicates', async () => {
  await seedAdmin(ds, 'admin@example.com'); await seedDemo(ds);
  const before = await products.count();
  await seedAdmin(ds, 'admin@example.com'); await seedDemo(ds);
  expect(await products.count()).toBe(before);
  expect(await users.countBy({ role: 'admin' })).toBe(1);
});
```

- [ ] **Step 2: Run** `npm run test:e2e -- seed`. Expected: FAIL.
- [ ] **Step 3: Implement** `npm run seed:admin` and `npm run seed:demo`. Demo data covers categories, brands, 20 products, one seller, a coupon, banners named as the home page expects, and the `flashcontnet` row. `seed:demo` refuses to run when `NODE_ENV=production`.
- [ ] **Step 4: Run** Step 2 again. Expected: PASS.
- [ ] **Step 5: Check** `git grep -niE "mongo|BEGIN PRIVATE KEY|platform-express" -- src test package.json`. Expected: no output.
- [ ] **Step 6: Commit** `feat: add sample data`.

---

### Task 13: Storefront changes (moved to the frontend upgrade project)

**Repository:** `../ecommerce-nextjs-frontend`. Create branch `feat/api-auth` from `denji_v1`, which has 2 unpushed commits. Keep them.

**Files:**
- Modify: `src/utils/CallFetch.ts`, `src/utils/CookiesHandler.ts`, `src/API/EcommerceApi.ts`, `components/hocs/withBuyerPrivate.tsx`, `components/pages/CheckoutPage/CheckoutPage.tsx`

**Interfaces:**
- Produces: `callFetch(url, requestOptions, accessToken?: string)`

- [ ] **Step 1: Send the token.** `callFetch` adds `Authorization: Bearer <token>` from its third argument, or from `CookiesHandler.getAccessToken()`. Add it only when the URL starts with `API_ENDPOINT`, because image uploads go to another service.
- [ ] **Step 2: Fix page guards.** `getUserAuth(slug, accessToken?)` passes the token through. `withBuyerPrivate` reads it from `context.req.cookies`, using the cookie name defined in `CookiesHandler`. Check every page that uses `getServerSideProps` or `getInitialProps` for the same problem.
- [ ] **Step 3: Handle `401`.** In the browser, clear the saved login and go to `/login?redirected=true`. Do not redirect if the failed call was a login.
- [ ] **Step 4: Update checkout.** Send `coupon_code` when a coupon is applied, and clear it when the coupon is rejected. Show the API's message on error instead of `An error occurred. Please try again.`
- [ ] **Step 5: Use `id` instead of `_id`** in `interfaces/models.ts`, `ProductCard.tsx` and `ProductDetails.tsx`. Then run `npm run build`. Expected: succeeds. If it already fails before these changes, record that first.
- [ ] **Step 6: Check in a browser** against the seeded API: sign-up, login, direct reload of a profile page, coupon, cash order, and an expired token.
- [ ] **Step 7: Commit** `feat: send login token and coupon code`.

---

### Task 14: Admin frontend changes (moved to the frontend upgrade project)

**Repository:** `../ecommerce-nextjs-admin-frontend`. Create branch `feat/api-auth` from `main`.

**Files:**
- Modify: `src/utils/CallFetch.ts`, `src/utils/CookiesHandler.ts`, `src/API/EcommerceApi.ts`, `components/hocs/{withAdminPrivate,withSellerPrivate}.tsx`, `pages/admin/customer_show/[slug].tsx`, `components/pages/AdminPage/Dashboard/ManageCategories/SubCategories/ToggleButton.tsx`, `components/pages/AdminPage/Dashboard/ManageCategories/Categories/CatToggleButton.tsx`, `components/pages/AdminPage/Dashboard/ManageProducts/ProductBrands/ProductBrandsEdit.tsx`

- [ ] **Step 1: Apply Task 13 Steps 1 to 3 here,** using this app's login page. Remove `console.log('res', result)` from `callFetch`.
- [ ] **Step 2: Use `id` instead of `_id`** in `interfaces/models.ts`, except in `stockData`. Replace the three hard-coded `localhost` calls with the matching `EcommerceApi` methods.
- [ ] **Step 3: Show order status `cancelled`** in the order view. Turn off the status menu for `declined` and `cancelled` orders.
- [ ] **Step 4: Run** `npm run build`. Expected: succeeds. If it already fails before these changes, record that first.
- [ ] **Step 5: Check in a browser:** admin login and reload, category toggle, product approval, order decline, seller login, and a seller being refused an admin page.
- [ ] **Step 6: Commit** `feat: send login token and remove local URLs`.

---

### Task 15: Journeys, deployment and README

**Files:**
- Create: `test/journeys.e2e-spec.ts`, `Dockerfile`, `.dockerignore`, `.github/workflows/ci.yml`
- Modify: `README.md`, `vercel.json` (keep or delete based on Step 3)

- [ ] **Step 1: Write journey tests,** each as one test using only HTTP calls:
  - Customer: login, browse, cart, coupon, online checkout, payment callback, paid order.
  - Seller: apply, admin approval, seller login, add product, receive order, request withdrawal.
  - Admin: login, approve product, decline order, confirm stock returned, remove a reported review.
- [ ] **Step 2: Run** `npm run test:e2e -- journeys`. Expected: PASS. Fix any failure in the task that owns the code.
- [ ] **Step 3: Test Vercel** with `npx vercel build`. This needs Rafin's login, so ask first. If the output cannot serve `/health`, delete `vercel.json` and use Docker.
- [ ] **Step 4: Build the container** on Node 24 with a non-root user. Migrations run as a separate release command. Check `/health` in the running container. Expected: `{"status":"ok"}`.
- [ ] **Step 5: Add CI** that installs with `npm ci`, starts PostgreSQL 17, then runs migrations, build and both test commands.
- [ ] **Step 6: Bring in the README edits** from `origin/upgrade`, then rewrite the README: summary, team credit, what the solo upgrade changed compared with `v1-team`, setup, environment names, tests and deployment. State only what is finished.
- [ ] **Step 7: Run everything** from a fresh clone using only the README. Expected: the app starts and all tests pass.
- [ ] **Step 8: Commit** `docs: document the NestJS 12 and PostgreSQL upgrade`.

## Before release

These need Rafin and are not part of any task:

- Replace the exposed Firebase key, and delete the exposed Mailgun key.
- Turn off the Google and Facebook sign-in methods in the Firebase console.
- Set `SEED_ADMIN_EMAIL` and run `seed:admin` on the live database.
- Release the backend and both frontends together.
