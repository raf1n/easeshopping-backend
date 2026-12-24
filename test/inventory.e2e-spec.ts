import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { Inventory } from '../src/modules/catalog/inventories/entities/inventory.entity';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeCategory, makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('inventory', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let inventory: Repository<Inventory>;
  let products: Repository<Product>;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, otherSeller: User;
  let product: Product;

  const stockOf = async ({ slug }: Product) => (await products.findOneByOrFail({ slug })).stock;
  const stockIn = (quantity: number) => ({ productSlug: product.slug, quantity, type: 'stockIn' });

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    inventory = ds.getRepository(Inventory);
    products = ds.getRepository(Product);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, { role: 'seller' });
    otherSeller = await makeUser(ds, { role: 'seller' });
    product = await makeProduct(ds, { sellerSlug: seller.slug, stock: 10 });
  });
  afterAll(() => app?.close());

  describe('stock entries', () => {
    it('adds stock and its ledger entry together', async () => {
      const res = await http.post('/inventories', stockIn(5), admin);
      expect(res.json()).toMatchObject({ productSlug: product.slug, quantity: 5, type: 'stockIn' });
      expect(await stockOf(product)).toBe(15);
      expect(await inventory.countBy({ productSlug: product.slug })).toBe(1);
    });

    it('records the stock that a new product starts with', async () => {
      const { catSlug } = await makeCategory(ds);
      const body = { productName: 'New', catSlug, price: 5, description: '', imageURL: [] };
      const { slug } = (await http.post('/products', { ...body, stock: 4 }, seller)).json();
      expect(await inventory.findBy({ productSlug: slug })).toMatchObject([{ quantity: 4, type: 'stockIn' }]);
      const empty = (await http.post('/products', body, seller)).json();
      expect(await inventory.countBy({ productSlug: empty.slug })).toBe(0);
    });

    it('takes the stock back when an entry is deleted', async () => {
      const { slug } = (await http.post('/inventories', stockIn(5), seller)).json();
      expect((await http.del(`/inventories/${slug}`, seller)).statusCode).toBe(200);
      // The admin screen then sends the stock it worked out itself. It must not be applied twice.
      expect((await http.patch(`/products/${product.slug}`, { stock: 10 }, seller)).statusCode).toBe(200);
      expect(await stockOf(product)).toBe(10);
      expect(await inventory.count()).toBe(0);
    });

    it('keeps an entry whose stock is already sold', async () => {
      const { slug } = (await http.post('/inventories', stockIn(5), admin)).json();
      await products.update({ slug: product.slug }, { stock: 2 });
      expect((await http.del(`/inventories/${slug}`, admin)).statusCode).toBe(409);
      expect(await stockOf(product)).toBe(2);
      expect(await inventory.count()).toBe(1);
    });

    it('does not delete the record of a sale', async () => {
      const sale = { slug: 'sale', productSlug: product.slug, quantity: 1, type: 'stockOut' as const };
      await inventory.save(sale);
      expect((await http.del('/inventories/sale', admin)).statusCode).toBe(409);
    });

    it.each([{ quantity: 0 }, { quantity: 1.5 }, { quantity: -3 }, { type: 'stockOut' }])(
      'rejects %j',
      async (change) => {
        expect((await http.post('/inventories', { ...stockIn(5), ...change }, admin)).statusCode).toBe(400);
      },
    );

    it("stops a seller changing another seller's stock", async () => {
      const { slug } = (await http.post('/inventories', stockIn(5), seller)).json();
      expect((await http.post('/inventories', stockIn(5), otherSeller)).statusCode).toBe(403);
      expect((await http.del(`/inventories/${slug}`, otherSeller)).statusCode).toBe(403);
      expect(await stockOf(product)).toBe(15);
    });
  });

  describe('stock reports', () => {
    beforeEach(async () => {
      const entry = { productSlug: product.slug, type: 'stockIn' as const };
      await inventory.save([
        { ...entry, slug: 'recent-1', quantity: 5 },
        { ...entry, slug: 'recent-2', quantity: 3 },
        { ...entry, slug: 'old', quantity: 100, createdAt: new Date('2020-01-01') },
        { ...entry, slug: 'sale', quantity: 2, type: 'stockOut' },
      ]);
    });

    it("totals the last month's movements by type", async () => {
      const unmoved = await makeProduct(ds);
      const listed = (await http.get('/products/admin/get-inventories', admin)).json().items;
      const bySlug = (slug: string) => listed.find((item: Product) => item.slug === slug);
      expect(bySlug(unmoved.slug).stockData).toEqual([]);
      expect(bySlug(product.slug).stockData).toHaveLength(2);
      expect(bySlug(product.slug).stockData).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'stockIn', totalCount: 8 }),
          expect.objectContaining({ type: 'stockOut', totalCount: 2, allData: [expect.anything()] }),
        ]),
      );
    });

    it('shows sellers only their own products', async () => {
      await makeProduct(ds);
      const url = `/products/seller/get-inventories/${seller.slug}`;
      expect((await http.get(url, seller)).json()).toMatchObject({
        items: [{ slug: product.slug }],
        total: 1,
      });
      expect((await http.get(url, otherSeller)).statusCode).toBe(403);
    });

    it('lists every stock-in entry of one product', async () => {
      const url = `/products/get-inventory/${product.slug}`;
      const { slug, stockInData } = (await http.get(url, seller)).json();
      expect(slug).toBe(product.slug);
      expect(stockInData.map((entry: Inventory) => entry.slug).sort()).toEqual([
        'old',
        'recent-1',
        'recent-2',
      ]);
      expect((await http.get(url, otherSeller)).statusCode).toBe(403);
    });
  });

  describe('CSV import', () => {
    const header =
      'productName,catSlug,subCatSlug,brandSlug,price,description,status,imageURL,offerPrice,stock,weight,seoTitle,seoDescription,Highlight (Top/ New/ Best/ Popular/ Featured)';
    const csv = (...rows: string[]) => ({ name: 'products.csv', content: [header, ...rows].join('\n') });
    const url = '/file-upload/upload';

    beforeEach(() => makeCategory(ds, { catSlug: 'phones' }));

    it('imports products', async () => {
      const row = 'Phone,phones,,,99.5,Nice,,"a.png, b.png",,7,,,,Top';
      const res = await http.upload(url, csv(row), admin);
      expect(res.json().message).toBe('File uploaded and processed successfully');
      expect(res.json().savedProducts).toHaveLength(1);
      expect(await products.findOneBy({ productName: 'Phone' })).toMatchObject({
        price: 99.5,
        brandSlug: null,
        imageURL: ['a.png', 'b.png'],
        stock: 7,
        status: 'active',
        approvalStatus: 'approved',
        isTopProduct: true,
        isFeatured: false,
      });
    });

    it.each([
      ['an invalid value', 'Bad,phones,,,abc,Nice,,a.png,,1,,,,'],
      ['an unknown category', 'Bad,nothing,,,10,Nice,,a.png,,1,,,,'],
    ])('saves nothing when one row has %s', async (_reason, badRow) => {
      const before = await products.count();
      const res = await http.upload(url, csv('Good,phones,,,10,Nice,,a.png,,1,,,,', badRow), admin);
      expect(res.statusCode).toBe(400);
      expect(JSON.stringify(res.json().message)).toContain('row 3');
      expect(await products.count()).toBe(before);
    });

    it('applies the seller rules', async () => {
      const res = await http.upload(url, csv('Phone,phones,,,99,Nice,,a.png,,1,,,,Top'), seller);
      expect(res.json().savedProducts).toMatchObject([
        { sellerSlug: seller.slug, addedBy: 'seller', approvalStatus: 'pending', isTopProduct: false },
      ]);
    });

    it('refuses other files, empty files and customers', async () => {
      const buyer = await makeUser(ds);
      expect((await http.upload(url, { name: 'a.exe', content: 'x' }, admin)).statusCode).toBe(400);
      expect((await http.upload(url, csv(), admin)).statusCode).toBe(400);
      expect((await http.post(url, {}, admin)).statusCode).toBe(400);
      expect((await http.upload(url, csv(), buyer)).statusCode).toBe(403);
      const huge = { name: 'a.csv', content: 'x'.repeat(2 * 1024 * 1024 + 1) };
      expect((await http.upload(url, huge, admin)).statusCode).toBe(413);
    });
  });
});
