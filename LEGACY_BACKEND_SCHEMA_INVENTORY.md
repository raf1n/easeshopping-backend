# Legacy Backend Schema Field Inventory

Generated from Mongoose schema property declarations. This is a raw extract and should be cross-checked for nested object fields and commented blocks.

| Schema File | Entity | Field | Type | Prop Metadata |
|---|---|---|---|---|
|address.schema.ts|Address|slug|string|  @Prop({ required: true })|
|address.schema.ts|Address|user_slug|string|  @Prop()|
|address.schema.ts|Address|name|string|  @Prop()|
|address.schema.ts|Address|email|string|  @Prop()|
|address.schema.ts|Address|phone|string|  @Prop()|
|address.schema.ts|Address|country|string|  @Prop()|
|address.schema.ts|Address|division|string|  @Prop()|
|address.schema.ts|Address|district|string|  @Prop()|
|address.schema.ts|Address|thana|string|  @Prop()|
|address.schema.ts|Address|address|string|  @Prop()|
|advertisement.schema.ts|Advertisement|slug|string|  @Prop()|
|advertisement.schema.ts|Advertisement|adName|string|  @Prop()|
|advertisement.schema.ts|Advertisement|adImage|string|  @Prop()|
|advertisement.schema.ts|Advertisement|title|string|  @Prop()|
|advertisement.schema.ts|Advertisement|title_one|string|  @Prop()|
|advertisement.schema.ts|Advertisement|title_two|string|  @Prop()|
|advertisement.schema.ts|Advertisement|badge|string|  @Prop()|
|advertisement.schema.ts|Advertisement|category_link|string|  @Prop()|
|advertisement.schema.ts|Advertisement|status|string|  @Prop()|
|blog-category.schema.ts|BlogCategory|name|string|  @Prop()|
|blog-category.schema.ts|BlogCategory|slug|string|  @Prop()|
|blog-category.schema.ts|BlogCategory|status|string|  @Prop()|
|blog.schema.ts|Blog|slug|string|  @Prop()|
|blog.schema.ts|Blog|imageURL|string|  @Prop()|
|blog.schema.ts|Blog|title|string|  @Prop()|
|blog.schema.ts|Blog|category_slug|string|  @Prop()|
|blog.schema.ts|Blog|category|string|  @Prop()|
|blog.schema.ts|Blog|description|string|  @Prop()|
|blog.schema.ts|Blog|long_description|string|  @Prop()|
|blog.schema.ts|Blog|isShowHomepage|string|  @Prop()|
|blog.schema.ts|Blog|status|string|  @Prop()|
|blog.schema.ts|Blog|seo_title|string|  @Prop()|
|blog.schema.ts|Blog|seo_description|string|  @Prop()|
|blog.schema.ts|Blog|postBy|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|slug|string|  @Prop({ required: true, unique: true })|
|blog_comment.schema.ts|BlogComment|name|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|email|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|userSlug|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|avatar|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|blogSlug|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|comment|string|  @Prop()|
|blog_comment.schema.ts|BlogComment|status|"active" | "inactive"|  @Prop({ default: "active" })|
|brand.schema.ts|Brand|slug|string|  @Prop()|
|brand.schema.ts|Brand|logo|string|  @Prop()|
|brand.schema.ts|Brand|name|string|  @Prop()|
|brand.schema.ts|Brand|status|string|  @Prop()|
|cart.schema.ts|Cart|slug|string|  @Prop()|
|cart.schema.ts|Cart|user_slug|string|  @Prop()|
|cart.schema.ts|Cart|product_slug|string|  @Prop()|
|cart.schema.ts|Cart|quantity|number|  @Prop()|
|category.schema.ts|Category|cat_slug|string|  @Prop({ required: true })|
|category.schema.ts|Category|cat_name|string|  @Prop({ required: true })|
|category.schema.ts|Category|cat_image|string|  @Prop()|
|category.schema.ts|Category|cat_status|string|  @Prop({ required: true })|
|coupon.schema.ts|Coupon|slug|string|  @Prop()|
|coupon.schema.ts|Coupon|name|string|  @Prop()|
|coupon.schema.ts|Coupon|code|string|  @Prop()|
|coupon.schema.ts|Coupon|items_number|number|  @Prop()|
|coupon.schema.ts|Coupon|apply_qty|number|  @Prop({ default: 0 })|
|coupon.schema.ts|Coupon|expired_date|string|  @Prop()|
|coupon.schema.ts|Coupon|status|string|  @Prop()|
|coupon.schema.ts|Coupon|minimum_purchase|number|  @Prop()|
|featured-category.schema.ts|FeaturedCategory|slug|string|  @Prop()|
|featured-category.schema.ts|FeaturedCategory|cat_name|string|  @Prop({ required: true })|
|featured-category.schema.ts|FeaturedCategory|cat_slug|string|  @Prop({ required: true })|
|featured-category.schema.ts|FeaturedCategory|image|string|  @Prop()|
|inventory.schema.ts|Inventory|slug|string|  @Prop()|
|inventory.schema.ts|Inventory|product_slug|string|  @Prop()|
|inventory.schema.ts|Inventory|quantity|number|  @Prop()|
|inventory.schema.ts|Inventory|type|"stockIn" | "stockOut"|  @Prop()|
|mega_menu_categories.schema.ts|MegaCategories|slug|string|  @Prop({ required: true })|
|mega_menu_categories.schema.ts|MegaCategories|cat_name|string|  @Prop()|
|mega_menu_categories.schema.ts|MegaCategories|cat_slug|string|  @Prop()|
|mega_menu_categories.schema.ts|MegaCategories|serial|number|  @Prop()|
|mega_menu_categories.schema.ts|MegaCategories|sub_cat_list|object[]|  @Prop()|
|mega_menu_categories.schema.ts|MegaCategories|status|"active" | "inactive"|  @Prop()|
|order.schema.ts|Order|subTotal|number|  @Prop()|
|order.schema.ts|Order|discount|number|  @Prop()|
|order.schema.ts|Order|shippingCost|number|  @Prop()|
|order.schema.ts|Order|total|number|  @Prop()|
|order.schema.ts|Order|slug|string|  @Prop()|
|order.schema.ts|Order|user_slug|string|  @Prop()|
|order.schema.ts|Order|payment_method|string|  @Prop()|
|order.schema.ts|Order|transaction_id|string|  @Prop()|
|order.schema.ts|Order|order_status|string|  @Prop({ default: "pending" })|
|order.schema.ts|Order|payment_status|string|  @Prop({ default: "pending" })|
|order.schema.ts|Order|product_list|Array<object>|  @Prop()|
|payment.schema.ts|Payment|order_slug|string|  @Prop()|
|payment.schema.ts|Payment|user_slug|string|  @Prop()|
|payment.schema.ts|Payment|payment_method|string|  @Prop()|
|payment.schema.ts|Payment|transaction_id|string|  @Prop()|
|popular-category.schema.ts|PopularCategory|slug|string|  @Prop({ default: "category_slug_1", required: true })|
|popular-category.schema.ts|PopularCategory|cat_image|string|  @Prop()|
|popular-category.schema.ts|PopularCategory|cat_slug|string|  @Prop()|
|product.schema.ts|Product|slug|string|  @Prop({ required: true })|
|product.schema.ts|Product|productName|string|  @Prop({ required: true })|
|product.schema.ts|Product|catSlug|string|  @Prop({ required: true })|
|product.schema.ts|Product|subCatSlug|string|  @Prop()|
|product.schema.ts|Product|brandSlug|string|  @Prop()|
|product.schema.ts|Product|price|number|  @Prop({ required: true })|
|product.schema.ts|Product|description|string|  @Prop({ required: true })|
|product.schema.ts|Product|status|string|  @Prop({ default: "active" })|
|product.schema.ts|Product|imageURL|Array<string>|  @Prop({ required: true })|
|product.schema.ts|Product|offerPrice|number|  @Prop()|
|product.schema.ts|Product|stock|number|  @Prop({ required: true })|
|product.schema.ts|Product|weight|number|  @Prop()|
|product.schema.ts|Product|seoTitle|string|  @Prop()|
|product.schema.ts|Product|seoDescription|string|  @Prop()|
|product.schema.ts|Product|isTopProduct|boolean|  @Prop({ default: false })|
|product.schema.ts|Product|isNewArrival|boolean|  @Prop({ default: false })|
|product.schema.ts|Product|isBestProduct|boolean|  @Prop({ default: false })|
|product.schema.ts|Product|isFeatured|boolean|  @Prop({ default: false })|
|product.schema.ts|Product|isPopular|boolean|  @Prop({ default: false })|
|product.schema.ts|Product|addedBy|string|  @Prop()|
|product.schema.ts|Product|approvalStatus|string|  @Prop({ default: "pending" })|
|product.schema.ts|Product|seller_slug|string|  @Prop()|
|product.schema.ts|Product|rating|number|  @Prop({ default: 0 })|
|reported-item.schema.ts|ReportedItem|slug|string|  @Prop()|
|reported-item.schema.ts|ReportedItem|product_slug|string|  @Prop()|
|reported-item.schema.ts|ReportedItem|user_slug|string|  @Prop()|
|reported-item.schema.ts|ReportedItem|title|string|  @Prop()|
|reported-item.schema.ts|ReportedItem|note|string|  @Prop()|
|review.schema.ts|Review|slug|string|  @Prop()|
|review.schema.ts|Review|order_slug|string|  @Prop()|
|review.schema.ts|Review|user_slug|string|  @Prop()|
|review.schema.ts|Review|product_slug|string|  @Prop()|
|review.schema.ts|Review|seller_slug|string|  @Prop()|
|review.schema.ts|Review|name|string|  @Prop()|
|review.schema.ts|Review|message|string|  @Prop()|
|review.schema.ts|Review|rating|number|  @Prop()|
|review.schema.ts|Review|status|string|  @Prop()|
|seller.schema.ts|Seller|slug|string|  @Prop()|
|seller.schema.ts|Seller|user_slug|string|  @Prop()|
|seller.schema.ts|Seller|email|string|  @Prop()|
|seller.schema.ts|Seller|phone|number|  @Prop()|
|seller.schema.ts|Seller|shop_name|string|  @Prop()|
|seller.schema.ts|Seller|address|string|  @Prop()|
|seller.schema.ts|Seller|status|string|  @Prop()|
|seller.schema.ts|Seller|logo|string|  @Prop()|
|seller.schema.ts|Seller|cover|string|  @Prop()|
|seo.schema.ts|Seo|slug|string|  @Prop()|
|seo.schema.ts|Seo|topic|string|  @Prop()|
|seo.schema.ts|Seo|seo_title|string|  @Prop()|
|seo.schema.ts|Seo|seo_description|string|  @Prop()|
|slider.schema.ts|Slider|slug|string|  @Prop()|
|slider.schema.ts|Slider|image|string|  @Prop()|
|slider.schema.ts|Slider|badge|string|  @Prop()|
|slider.schema.ts|Slider|titleOne|string|  @Prop()|
|slider.schema.ts|Slider|titleTWo|string|  @Prop()|
|slider.schema.ts|Slider|productLink|string|  @Prop()|
|slider.schema.ts|Slider|serial|number|  @Prop()|
|slider.schema.ts|Slider|status|string|  @Prop()|
|sub-category.schema.ts|SubCategories|slug|string|  @Prop()|
|sub-category.schema.ts|SubCategories|cat_slug|string|  @Prop()|
|sub-category.schema.ts|SubCategories|subcat_name|string|  @Prop()|
|sub-category.schema.ts|SubCategories|subcat_status|string|  @Prop({ required: true })|
|subscriber.schema.ts|Subscriber|slug|string|  @Prop({ required: true, unique: true })|
|subscriber.schema.ts|Subscriber|email|string|  @Prop()|
|subscriber.schema.ts|Subscriber|user_slug|string|  @Prop()|
|user.schema.ts|User|fullName|string|  @Prop()|
|user.schema.ts|User|phone|string|  @Prop()|
|user.schema.ts|User|googleFullName|string|  @Prop()|
|user.schema.ts|User|avatar|string|  @Prop()|
|user.schema.ts|User|email|string|  @Prop()|
|user.schema.ts|User|tokenType|string|  @Prop()|
|user.schema.ts|User|role|string|  @Prop()|
|user.schema.ts|User|slug|string|  @Prop({ unique: true })|
|user.schema.ts|User|status|string|  @Prop()|
|user.schema.ts|User|user_email|string|  @Prop()|
|wishlist.schema.ts|Wishlist|wishlist_slug|string|  @Prop()|
|wishlist.schema.ts|Wishlist|slug|string|  @Prop()|
|wishlist.schema.ts|Wishlist|productName|string|  @Prop()|
|wishlist.schema.ts|Wishlist|catSlug|string|  @Prop()|
|wishlist.schema.ts|Wishlist|subCatSlug|string|  @Prop()|
|wishlist.schema.ts|Wishlist|brandSlug|string|  @Prop()|
|wishlist.schema.ts|Wishlist|price|number|  @Prop()|
|wishlist.schema.ts|Wishlist|description|string|  @Prop()|
|wishlist.schema.ts|Wishlist|status|string|  @Prop()|
|wishlist.schema.ts|Wishlist|imageURL|Array<string>|  @Prop()|
|wishlist.schema.ts|Wishlist|offerPrice|string|  @Prop()|
|wishlist.schema.ts|Wishlist|weight|number|  @Prop()|
|wishlist.schema.ts|Wishlist|stock|number|  @Prop()|
|wishlist.schema.ts|Wishlist|seoTitle|string|  @Prop()|
|wishlist.schema.ts|Wishlist|seoDescription|string|  @Prop()|
|wishlist.schema.ts|Wishlist|isTopProduct|boolean|  @Prop()|
|wishlist.schema.ts|Wishlist|isNewArrival|boolean|  @Prop()|
|wishlist.schema.ts|Wishlist|isBestProduct|boolean|  @Prop()|
|wishlist.schema.ts|Wishlist|isFeatured|boolean|  @Prop()|
|wishlist.schema.ts|Wishlist|isPopular|boolean|  @Prop()|
|wishlist.schema.ts|Wishlist|addedBy|string|  @Prop()|
|wishlist.schema.ts|Wishlist|user_slug|string|  @Prop()|
|withdraw.schema.ts|Withdraw|slug|string|  @Prop({ unique: true })|
|withdraw.schema.ts|Withdraw|seller_slug|string|  @Prop()|
|withdraw_method.schema.ts|WithdrawMethod|slug|string|  @Prop({ unique: true })|
|withdraw_method.schema.ts|WithdrawMethod|name|string|  @Prop()|
|withdraw_method.schema.ts|WithdrawMethod|min|number|  @Prop()|
|withdraw_method.schema.ts|WithdrawMethod|max|number|  @Prop()|
|withdraw_method.schema.ts|WithdrawMethod|charge|number|  @Prop()|
|withdraw_method.schema.ts|WithdrawMethod|status|string|  @Prop({ default: "inactive"})|
|withdraw_method.schema.ts|WithdrawMethod|description|string|  @Prop()|
