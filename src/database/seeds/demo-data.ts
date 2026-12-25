import { AD_PLACES } from '../../modules/content/advertisements/entities/advertisement.entity';

const image = (text: string, size = '600x600') =>
  `https://placehold.co/${size}?text=${encodeURIComponent(text)}`;
/** The storefront serves these pictures from its `public/demo` folder. */
const photo = (name: string) => `${process.env.FRONTEND_URL || 'http://localhost:3000'}/demo/${name}.jpg`;
const fileName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
const slugOf = (name: string) => `demo_${fileName(name)}`;

/** Category, its subcategories, and its products: name, brand, subcategory, description, price, offer price. */
type DemoProduct = [
  name: string,
  brand: string,
  subCategory: string,
  description: string,
  price: number,
  offerPrice?: number,
];
const CATALOGUE: { category: string; products: DemoProduct[] }[] = [
  {
    category: 'Electronics',
    products: [
      [
        'Nova X Smartphone',
        'Nova',
        'Phones',
        'A bright 6.5 inch screen, 128 GB of storage and a battery that lasts the whole day. Works with two SIM cards.',
        42000,
        38500,
      ],
      [
        'Nova Lite Smartphone',
        'Nova',
        'Phones',
        'A light phone for calls, messages and photos. 64 GB of storage, with room for a memory card.',
        18500,
      ],
      [
        'Pulse Wireless Earbuds',
        'Pulse',
        'Audio',
        'Small earbuds with a charging case. Five hours of music on one charge, and twenty more from the case.',
        4200,
        3600,
      ],
      [
        'Pulse Studio Headphones',
        'Pulse',
        'Audio',
        'Soft ear cushions and a clear, even sound for long hours of work or music. The cable is 1.5 metres long.',
        9800,
      ],
      [
        'Pulse Mini Speaker',
        'Pulse',
        'Audio',
        'A speaker that fits in one hand and fills a room. Connects with Bluetooth or a cable.',
        2900,
        2450,
      ],
    ],
  },
  {
    category: 'Fashion',
    products: [
      [
        'Cotton Panjabi',
        'Loom',
        'Men',
        'Woven cotton that stays cool in the heat. A straight cut with side pockets.',
        2200,
        1850,
      ],
      [
        'Classic Denim Jacket',
        'Loom',
        'Men',
        'Sturdy blue denim with two chest pockets. It gets softer each time you wear it.',
        3400,
      ],
      [
        'Jamdani Saree',
        'Loom',
        'Women',
        'Red patterns woven by hand into fine grey cotton. Six yards, with a matching blouse piece.',
        8500,
        7900,
      ],
      [
        'Linen Kurti',
        'Loom',
        'Women',
        'Light linen with an embroidered front. Sleeveless, with open sides.',
        1900,
      ],
      [
        'Canvas Sneakers',
        'Stride',
        'Shoes',
        'Blue canvas on a white rubber sole. Easy to clean and light enough for every day.',
        2600,
        2200,
      ],
    ],
  },
  {
    category: 'Home and Kitchen',
    products: [
      [
        'Non-stick Pan Set',
        'Hearth',
        'Cookware',
        'Two pans, 20 and 26 cm wide, that need very little oil. For gas and electric stoves.',
        3900,
        3400,
      ],
      [
        'Pressure Cooker 5L',
        'Hearth',
        'Cookware',
        'Cooks rice, lentils and meat in a fraction of the time. Aluminium, with a spare gasket in the box.',
        4500,
      ],
      [
        'Electric Kettle',
        'Hearth',
        'Appliances',
        'Boils 1.7 litres in about five minutes and switches itself off.',
        1750,
        1490,
      ],
      [
        'Hand Blender',
        'Hearth',
        'Appliances',
        'Blends soup in the pot and spices in the cup. The steel foot comes off for washing.',
        2300,
      ],
      [
        'Cream Table Lamp',
        'Hearth',
        'Decor',
        'A ceramic lamp with a fabric shade that gives a soft, warm light. The bulb is included.',
        1600,
      ],
    ],
  },
  {
    category: 'Sports',
    products: [
      [
        'Match Football',
        'Stride',
        'Football',
        'Size 5, with stitched panels that keep their shape on grass and on hard ground.',
        1400,
        1200,
      ],
      [
        'Goalkeeper Gloves',
        'Stride',
        'Football',
        'Thick latex palms for a sure grip, and a wide strap that holds the wrist.',
        1100,
      ],
      [
        'Kashmir Willow Bat',
        'Stride',
        'Cricket',
        'Full size Kashmir willow with a thick edge. Ready for leather and tape balls.',
        3800,
        3300,
      ],
      [
        'Yoga Mat',
        'Stride',
        'Fitness',
        'A woven cotton mat that rolls up small and can go in the washing machine.',
        1300,
      ],
      [
        'Adjustable Dumbbells',
        'Stride',
        'Fitness',
        'Two bars and plates up to 15 kg each. Change the weight as you get stronger.',
        7200,
      ],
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
  catImage: photo(`category_${fileName(category)}`),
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
  products.map(([productName, brand, subCategory, description, price, offerPrice], index) => ({
    slug: slugOf(productName),
    productName,
    catSlug: slugOf(category),
    subCatSlug: slugOf(`${category} ${subCategory}`),
    brandSlug: slugOf(brand),
    price,
    offerPrice,
    stock: 25,
    description,
    imageURL: [photo(fileName(productName))],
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

export const sliders = [
  {
    slug: 'demo_slider_1',
    image: photo('slide_fashion'),
    titleOne: 'The colours of Jamdani',
    titleTwo: 'Sarees, panjabis and kurtis, from ৳1,850',
    productLink: '/products?categories=demo_fashion',
    serial: 1,
  },
  {
    slug: 'demo_slider_2',
    image: photo('slide_audio'),
    titleOne: 'Small speaker, full room',
    titleTwo: 'Speakers and headphones for home, from ৳2,450',
    productLink: '/products?subCategory=demo_electronics_audio',
    serial: 2,
  },
];

export const advertisements = [
  {
    adName: AD_PLACES.sliderOne,
    adImage: photo('banner_yoga'),
    titleOne: 'Mats and weights for training at home',
    titleTwo: 'Roll out, stretch, repeat',
    categoryLink: '/products?subCategory=demo_sports_fitness',
    status: 'active' as const,
  },
  {
    adName: AD_PLACES.sliderTwo,
    adImage: photo('banner_denim'),
    titleOne: 'A jacket for the cooler months',
    titleTwo: 'Denim that lasts',
    categoryLink: 'demo_classic_denim_jacket',
    status: 'active' as const,
  },
  {
    adName: AD_PLACES.adOne,
    adImage: photo('banner_saree'),
    titleOne: 'Fine cotton with patterns woven by hand',
    titleTwo: 'A saree for the big day',
    categoryLink: 'demo_jamdani_saree',
    status: 'active' as const,
  },
  {
    adName: AD_PLACES.adTwo,
    adImage: photo('banner_desk'),
    titleOne: 'Phones, earbuds and headphones',
    titleTwo: 'Everything for your desk',
    categoryLink: '/products?categories=demo_electronics',
    status: 'active' as const,
  },
];

const FLASH_SALE_DAYS = 30;
export const flashSaleBanner = {
  title: 'Flash sale',
  offer: '15',
  time: new Date(Date.now() + FLASH_SALE_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  imageHome: photo('flash_sale'),
  imageFlash: photo('flash_sale'),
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

export const blogs = [
  {
    title: 'How to choose your next phone',
    imageURL: photo('blog_phone'),
    description: 'Three questions to answer before you look at a single price.',
    longDescription:
      '<p>Start with what you do most. Photos need a good camera, and long trips need a big battery.</p><p>Then look at storage. Pictures and videos fill 64 GB sooner than you think.</p><p>Last, hold it in your hand. A phone that is too wide is tiring every day.</p>',
  },
  {
    title: 'Caring for a Jamdani saree',
    imageURL: photo('blog_saree'),
    description: 'How to wash, dry and fold fine cotton so that it lasts for years.',
    longDescription:
      '<p>Wash it by hand in cold water with a mild soap, and never wring it.</p><p>Dry it flat in the shade. Strong sun takes the colour out.</p><p>Fold it along new lines every few months, so that the threads do not break in one place.</p>',
  },
].map((blog) => ({
  ...blog,
  slug: slugOf(blog.title),
  categorySlug: blogCategory.slug,
  isShowHomepage: true,
}));
