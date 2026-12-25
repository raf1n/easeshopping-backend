import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { buildOpenApi } from '../src/openapi/openapi';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';

/** Who may use each route. A new route needs a login, unless it is added here on purpose. */
const PUBLIC = `
  advertisements_findActive auth_forgotPassword auth_loginCustomer auth_loginStaff auth_logout
  auth_refresh auth_register auth_resendVerification auth_resetPassword auth_verifyEmail
  blogCategories_findActive blogComments_findForBlog blogs_findOne blogs_findPublic brands_findActive
  brands_findOne categories_findActive categories_findOne featuredCategories_findAll
  flashSale_findActive flashSale_findContent health_check home_getHomePage home_getSiteData
  megaMenuCategories_findForHeader megaMenuCategories_findOne popularCategories_findAll products_filter
  products_filterByShop products_findOne products_findRelated products_findShopProducts
  reviews_findForProduct seo_findAll seo_findOne sliders_findActive subCategories_findActive
  subCategories_findOne subscribers_subscribe subscribers_unsubscribe users_findSellers
`;

/** For sellers and admins. */
const STAFF = `
  dashboard_getSellerSummary inventories_addStock inventories_findHistory inventories_removeStock
  orders_findOneForSeller productImport_importProducts products_create products_remove products_update
  reportedItems_findOne reviews_findOne withdrawMethods_findAll withdrawMethods_findOne withdraws_create
  withdraws_findAll withdraws_findBalance
`;

const ADMIN = `
  advertisements_create advertisements_findAll advertisements_findOne advertisements_update
  blogCategories_create blogCategories_findAll blogCategories_findOne blogCategories_remove
  blogCategories_update blogCategories_updateStatus blogComments_findForAdmin blogComments_remove
  blogComments_updateStatus blogs_create blogs_findForAdmin blogs_remove blogs_update blogs_updateStatus
  brands_create brands_findForAdmin brands_remove brands_update categories_create
  categories_findForAdmin categories_remove categories_update coupons_create coupons_findForAdmin
  coupons_findOne coupons_remove coupons_update dashboard_getSummary featuredCategories_create
  featuredCategories_remove featuredCategories_update flashSale_create flashSale_findForAdmin
  flashSale_remove flashSale_saveContent flashSale_update inventories_findAdminReport
  megaMenuCategories_create megaMenuCategories_findForAdmin megaMenuCategories_remove
  megaMenuCategories_update orders_findForAdmin orders_remove orders_updateStatus payments_decide
  payments_findAll popularCategories_create popularCategories_remove popularCategories_update
  products_findForAdmin reportedItems_findForAdmin reportedItems_remove reviews_findForAdmin
  reviews_remove reviews_updateStatus sellerApplications_decide sellerApplications_findForAdmin
  seo_create seo_update sliders_create sliders_findForAdmin sliders_findOne sliders_remove
  sliders_update subCategories_create subCategories_findForAdmin subCategories_remove
  subCategories_update subscribers_findAll subscribers_remove subscribers_sendNewsletter
  users_createAdmin users_findAdmins users_findCustomers users_remove users_removeAdmin
  users_updateAccount users_updateSellerStatus withdrawMethods_create withdrawMethods_remove
  withdrawMethods_update withdraws_decide
`;

/** For any role, but only for the user's own records. `users_findSellers` is public for active sellers. */
const OWNER = `
  addresses_findByAccount cart_clear home_getSiteDataWithUser users_findByEmail users_findBySlug
  users_findSellers users_updateProfile wishlist_clear
`;

/** The same, for sellers. */
const OWNING_SELLER = `
  inventories_findSellerReport orders_findForSeller products_findForSeller reportedItems_findForSeller
  reviews_findForSeller users_updateShop
`;

const CUSTOMER = `
  sellerApplications_apply
`;

const listOf = (names: string) => names.trim().split(/\s+/).sort();

describe('access', () => {
  let app: NestNodeApplication;
  let http: ReturnType<typeof httpClient>;
  let buyer: User, seller: User;
  let operations: { id: string; method: string; url: string }[];

  beforeAll(async () => {
    app = await createTestApp();
    http = httpClient(app);
    await resetDb(app);
    const ds = app.get(DataSource);
    buyer = await makeUser(ds);
    seller = await makeUser(ds, { role: 'seller' });
    operations = Object.entries(buildOpenApi(app).paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, { operationId }]) => ({
        id: operationId,
        method,
        // Belongs to nobody, so that only the role can open a route.
        url: path.replace(/\{\w+\}/g, 'nobody'),
      })),
    );
  });
  afterAll(() => app?.close());

  const idsWhere = async (expected: number, user?: User) => {
    const ids: string[] = [];
    for (const { id, method, url } of operations) {
      const send = { get: http.get, delete: http.del }[method];
      const answer = send
        ? await send(url, user)
        : await http[method as 'post' | 'patch' | 'put'](url, {}, user);
      if (answer.statusCode === expected) ids.push(id);
    }
    return ids.sort();
  };

  it('needs a login everywhere except on the public routes', async () => {
    const locked = new Set(await idsWhere(401));
    const open = operations.map(({ id }) => id).filter((id) => !locked.has(id));
    expect(open.sort()).toEqual(listOf(PUBLIC));
  });

  it('keeps staff routes from customers, and admin routes from sellers', async () => {
    const refused = { buyer: await idsWhere(403, buyer), seller: await idsWhere(403, seller) };
    const refusedToBoth = ADMIN + OWNER + OWNING_SELLER;
    expect(refused).toEqual({
      buyer: listOf(refusedToBoth + STAFF),
      seller: listOf(refusedToBoth + CUSTOMER),
    });
  });
});
