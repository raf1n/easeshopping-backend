import { Address } from '../modules/addresses/entities/address.entity';
import { Advertisement } from '../modules/advertisements/entities/advertisement.entity';
import { EmailToken } from '../modules/auth/entities/email-token.entity';
import { Password } from '../modules/auth/entities/password.entity';
import { RefreshToken } from '../modules/auth/entities/refresh-token.entity';
import { BlogCategory } from '../modules/blog-categories/entities/blog-category.entity';
import { BlogComment } from '../modules/blog-comments/entities/blog-comment.entity';
import { Blog } from '../modules/blogs/entities/blog.entity';
import { Brand } from '../modules/brands/entities/brand.entity';
import { CartItem } from '../modules/cart/entities/cart-item.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { Coupon } from '../modules/coupons/entities/coupon.entity';
import { FeaturedCategory } from '../modules/featured-categories/entities/featured-category.entity';
import { FlashSale } from '../modules/flash-sale/entities/flash-sale.entity';
import { Inventory } from '../modules/inventories/entities/inventory.entity';
import { MegaCategory } from '../modules/mega-menu-categories/entities/mega-category.entity';
import { OrderItem } from '../modules/orders/entities/order-item.entity';
import { Order } from '../modules/orders/entities/order.entity';
import { Payment } from '../modules/payments/entities/payment.entity';
import { PopularCategory } from '../modules/popular-categories/entities/popular-category.entity';
import { Product } from '../modules/products/entities/product.entity';
import { ReportedItem } from '../modules/reported-items/entities/reported-item.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { Seo } from '../modules/seo/entities/seo.entity';
import { Slider } from '../modules/sliders/entities/slider.entity';
import { SubCategory } from '../modules/sub-categories/entities/sub-category.entity';
import { Subscriber } from '../modules/subscribers/entities/subscriber.entity';
import { User } from '../modules/users/entities/user.entity';
import { WishlistItem } from '../modules/wishlist/entities/wishlist-item.entity';
import { WithdrawMethod } from '../modules/withdraw-methods/entities/withdraw-method.entity';
import { Withdraw } from '../modules/withdraws/entities/withdraw.entity';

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
  Seo,
  Slider,
  SubCategory,
  Subscriber,
  User,
  WishlistItem,
  WithdrawMethod,
  Withdraw,
];
