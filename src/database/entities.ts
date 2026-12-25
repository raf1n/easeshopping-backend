import { Address } from '../modules/accounts/addresses/entities/address.entity';
import { Advertisement } from '../modules/content/advertisements/entities/advertisement.entity';
import { EmailToken } from '../modules/accounts/auth/tokens/email-token.entity';
import { Password } from '../modules/accounts/auth/passwords/password.entity';
import { RefreshToken } from '../modules/accounts/auth/tokens/refresh-token.entity';
import { BlogCategory } from '../modules/content/blog-categories/entities/blog-category.entity';
import { BlogComment } from '../modules/content/blog-comments/entities/blog-comment.entity';
import { Blog } from '../modules/content/blogs/entities/blog.entity';
import { Brand } from '../modules/catalog/brands/entities/brand.entity';
import { CartItem } from '../modules/sales/cart/entities/cart-item.entity';
import { Category } from '../modules/catalog/categories/entities/category.entity';
import { Coupon } from '../modules/sales/coupons/entities/coupon.entity';
import { FeaturedCategory } from '../modules/content/featured-categories/entities/featured-category.entity';
import { FlashSale } from '../modules/content/flash-sale/entities/flash-sale.entity';
import { Inventory } from '../modules/catalog/inventories/entities/inventory.entity';
import { MegaCategory } from '../modules/content/mega-menu-categories/entities/mega-category.entity';
import { OrderItem } from '../modules/sales/orders/entities/order-item.entity';
import { Order } from '../modules/sales/orders/entities/order.entity';
import { Payment } from '../modules/sales/payments/entities/payment.entity';
import { PopularCategory } from '../modules/content/popular-categories/entities/popular-category.entity';
import { Product } from '../modules/catalog/products/entities/product.entity';
import { ReportedItem } from '../modules/feedback/reported-items/entities/reported-item.entity';
import { Review } from '../modules/feedback/reviews/entities/review.entity';
import { Seo } from '../modules/content/seo/entities/seo.entity';
import { Slider } from '../modules/content/sliders/entities/slider.entity';
import { SubCategory } from '../modules/catalog/sub-categories/entities/sub-category.entity';
import { Subscriber } from '../modules/content/subscribers/entities/subscriber.entity';
import { User } from '../modules/accounts/users/entities/user.entity';
import { WishlistItem } from '../modules/sales/wishlist/entities/wishlist-item.entity';
import { WithdrawMethod } from '../modules/sellers/withdraw-methods/entities/withdraw-method.entity';
import { SellerApplication } from '../modules/sellers/applications/entities/seller-application.entity';
import { Withdraw } from '../modules/sellers/withdraws/entities/withdraw.entity';

/** Every table in the database. A new entity must be added here. */
export const entities = [
  Address,
  Advertisement,
  BlogCategory,
  BlogComment,
  Blog,
  Brand,
  CartItem,
  Category,
  Coupon,
  EmailToken,
  FeaturedCategory,
  FlashSale,
  Inventory,
  MegaCategory,
  OrderItem,
  Order,
  Password,
  Payment,
  PopularCategory,
  Product,
  RefreshToken,
  ReportedItem,
  Review,
  SellerApplication,
  Seo,
  Slider,
  SubCategory,
  Subscriber,
  User,
  WishlistItem,
  WithdrawMethod,
  Withdraw,
];
