import { AD_PLACES } from '../../modules/content/advertisements/entities/advertisement.entity';

const image = (text: string, size = '600x600') =>
  `https://placehold.co/${size}?text=${encodeURIComponent(text)}`;
const slugOf = (name: string) => `demo_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

/** Category, its subcategories, and its products: name, brand, subcategory, price, offer price. */
type DemoProduct = [name: string, brand: string, subCategory: string, price: number, offerPrice?: number];
const CATALOGUE: { category: string; products: DemoProduct[] }[] = [
  {
    category: 'Electronics',
    products: [
      ['Nova X Smartphone', 'Nova', 'Phones', 42000, 38500],
      ['Nova Lite Smartphone', 'Nova', 'Phones', 18500],
      ['Pulse Wireless Earbuds', 'Pulse', 'Audio', 4200, 3600],
      ['Pulse Studio Headphones', 'Pulse', 'Audio', 9800],
      ['Pulse Mini Speaker', 'Pulse', 'Audio', 2900, 2450],
    ],
  },
  {
    category: 'Fashion',
    products: [
      ['Cotton Panjabi', 'Loom', 'Men', 2200, 1850],
      ['Classic Denim Jacket', 'Loom', 'Men', 3400],
      ['Jamdani Saree', 'Loom', 'Women', 8500, 7900],
      ['Linen Kurti', 'Loom', 'Women', 1900],
      ['Canvas Sneakers', 'Stride', 'Shoes', 2600, 2200],
    ],
  },
  {
    category: 'Home and Kitchen',
    products: [
      ['Non-stick Pan Set', 'Hearth', 'Cookware', 3900, 3400],
      ['Pressure Cooker 5L', 'Hearth', 'Cookware', 4500],
      ['Electric Kettle', 'Hearth', 'Appliances', 1750, 1490],
      ['Hand Blender', 'Hearth', 'Appliances', 2300],
      ['Bamboo Table Lamp', 'Hearth', 'Decor', 1600],
    ],
  },
  {
    category: 'Sports',
    products: [
      ['Match Football', 'Stride', 'Football', 1400, 1200],
      ['Goalkeeper Gloves', 'Stride', 'Football', 1100],
      ['Kashmir Willow Bat', 'Stride', 'Cricket', 3800, 3300],
      ['Yoga Mat', 'Stride', 'Fitness', 1300],
      ['Adjustable Dumbbells', 'Stride', 'Fitness', 7200],
    ],
  },
];

export const seller = {
  slug: 'demo_seller',
  email: 'seller@easeshopping.example',
  fullName: 'Demo Seller',
  role: 'seller',
  shop: { shopName: 'Demo Shop', shopAddress: 'Dhaka', greetingsMessage: 'Welcome to our shop' },
} as const;

export const categories = CATALOGUE.map(({ category }) => ({
  catSlug: slugOf(category),
  catName: category,
  catImage: image(category),
}));

export const subCategories = CATALOGUE.flatMap(({ category, products }) =>
  [...new Set(products.map(([, , subCategory]) => subCategory))].map((subcatName) => ({
    slug: slugOf(`${category} ${subcatName}`),
    catSlug: slugOf(category),
    subcatName,
  })),
);

const brandNames = new Set(CATALOGUE.flatMap(({ products }) => products.map(([, brand]) => brand)));
export const brands = [...brandNames].map((name) => ({
  slug: slugOf(name),
  name,
  logo: image(name, '200x100'),
}));

export const products = CATALOGUE.flatMap(({ category, products }) =>
  products.map(([productName, brand, subCategory, price, offerPrice], index) => ({
    slug: slugOf(productName),
    productName,
    catSlug: slugOf(category),
    subCatSlug: slugOf(`${category} ${subCategory}`),
    brandSlug: slugOf(brand),
    price,
    offerPrice,
    stock: 25,
    description: `${productName} by ${brand}.`,
    imageURL: [image(productName)],
    approvalStatus: 'approved' as const,
    // The last product of each category belongs to the seller.
    ...(index === products.length - 1 && { sellerSlug: seller.slug, addedBy: 'seller' as const }),
    isFeatured: index === 0,
    isPopular: index === 1,
    isTopProduct: index === 2,
    isBestProduct: index === 3,
    isNewArrival: index === 4,
  })),
);

export const coupon = {
  slug: 'demo_coupon',
  name: 'Welcome',
  code: 'WELCOME10',
  discount: { role: 'percent', value: 10 },
  itemsNumber: 1000,
  expiredDate: '2099-12-31',
  minimumPurchase: 1000,
} as const;

export const sliders = ['New arrivals', 'Winter offers'].map((title, index) => ({
  slug: `demo_slider_${index + 1}`,
  image: image(title, '1200x500'),
  badge: 'Sale',
  titleOne: title,
  titleTwo: 'Up to 20% off',
  productLink: '/products',
  serial: index + 1,
}));

export const advertisements = Object.values(AD_PLACES).map((adName) => ({
  adName,
  adImage: image(adName, '800x400'),
  titleOne: 'Limited time',
  titleTwo: 'Shop the collection',
  badge: 'New',
  categoryLink: '/products',
  status: 'active' as const,
}));

export const flashSaleBanner = {
  title: 'Flash sale',
  offer: '20',
  time: '2099-12-31',
  imageHome: image('Flash sale', '1200x400'),
  imageFlash: image('Flash sale', '1200x400'),
  status: 'active' as const,
};

export const flashSaleProducts = products
  .filter(({ offerPrice }) => offerPrice)
  .slice(0, 4)
  .map(({ slug }) => ({ slug: `${slug}_sale`, productSlug: slug, status: 'active' }));

export const popularCategories = categories.map(({ catSlug, catImage }) => ({
  slug: `${catSlug}_popular`,
  catSlug,
  catImage,
}));

export const featuredCategories = categories.map(({ catSlug, catName, catImage }) => ({
  slug: `${catSlug}_featured`,
  catSlug,
  catName,
  image: catImage,
}));

export const megaCategories = categories.slice(0, 3).map(({ catSlug, catName }, index) => ({
  slug: `${catSlug}_menu`,
  catSlug,
  catName,
  serial: index + 1,
  subCatList: subCategories
    .filter((subCategory) => subCategory.catSlug === catSlug)
    .map(({ slug, subcatName }) => ({ label: subcatName, value: slug })),
}));

export const blogCategory = { slug: 'demo_guides', name: 'Guides' };

export const blogs = ['How to choose your next phone', 'Caring for a Jamdani saree'].map((title) => ({
  slug: slugOf(title),
  title,
  categorySlug: blogCategory.slug,
  category: blogCategory.name,
  imageURL: image(title, '800x450'),
  description: `${title}: a short guide.`,
  longDescription: `<p>${title}: a short guide.</p>`,
  isShowHomepage: 'yes',
}));
