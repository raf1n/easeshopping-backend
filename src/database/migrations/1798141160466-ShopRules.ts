import { MigrationInterface, QueryRunner } from 'typeorm';

export class ShopRules1798141160466 implements MigrationInterface {
  name = 'ShopRules1798141160466';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "FK_09997be8caef986adbd8be87d0c"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_be5b4109e914b47412d6b26b7a"
        `);
    await queryRunner.query(`
            ALTER TABLE "blogs" DROP COLUMN "category"
        `);
    await queryRunner.query(`ALTER TABLE "withdraws" RENAME COLUMN "method" TO "method_slug"`);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD "charge" numeric(12, 2) NOT NULL DEFAULT '0'
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD "status" character varying NOT NULL DEFAULT 'pending'
        `);
    await queryRunner.query(
      `ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" TYPE boolean USING COALESCE("is_show_homepage", 'no') = 'yes' `,
    );
    await queryRunner.query(`ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" SET DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" SET NOT NULL`);
    await queryRunner.query(`
            CREATE INDEX "IDX_f70034063bf47f9a12b2b60389" ON "orders" ("coupon_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "orders_unpaid" ON "orders" ("created_at")
            WHERE payment_method = 'ssl'
                AND order_status = 'pending'
                AND payment_status = 'pending'
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_28733a348c33b33b38e1d6faf9" ON "orders" ("user_slug", "created_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_2f122d8856f40e8c707906586d" ON "payments" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_32b41cdb985a296213e9a928b5" ON "payments" ("status")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_48bfd3c326dc18a3dd95c4db00" ON "subscribers" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_2ec3852930d3bf1979cf1b39f0" ON "withdraws" ("method_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_f1f44b61ec310e20d2b1d6fd87" ON "withdraws" ("status")
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "users_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "users_role" CHECK (role IN ('buyer', 'seller', 'admin'))
        `);
    await queryRunner.query(`
            ALTER TABLE "advertisements"
            ADD CONSTRAINT "advertisements_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_categories"
            ADD CONSTRAINT "blog_categories_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "blogs"
            ADD CONSTRAINT "blogs_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments"
            ADD CONSTRAINT "blog_comments_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "brands"
            ADD CONSTRAINT "brands_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "categories"
            ADD CONSTRAINT "categories_status" CHECK (cat_status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "sub_categories"
            ADD CONSTRAINT "sub_categories_status" CHECK (subcat_status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "products_money" CHECK (
                    price >= 0
                    AND offer_price >= 0
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "products_added_by" CHECK (added_by IN ('admin', 'seller'))
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "products_approval_status" CHECK (approval_status IN ('pending', 'approved'))
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "products_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons"
            ADD CONSTRAINT "coupons_amounts" CHECK (
                    items_number >= 0
                    AND apply_qty >= 0
                    AND minimum_purchase >= 0
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons"
            ADD CONSTRAINT "coupons_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "flash_sales"
            ADD CONSTRAINT "flash_sales_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "inventories"
            ADD CONSTRAINT "inventories_type" CHECK (type IN ('stockIn', 'stockOut'))
        `);
    await queryRunner.query(`
            ALTER TABLE "mega_categories"
            ADD CONSTRAINT "mega_categories_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "orders_money" CHECK (
                    sub_total >= 0
                    AND discount >= 0
                    AND shipping_cost >= 0
                    AND total >= 0
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "orders_payment_method" CHECK (payment_method IN ('ssl', 'cod', 'bKash'))
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "orders_payment_status" CHECK (payment_status IN ('pending', 'success'))
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "orders_order_status" CHECK (
                    order_status IN (
                        'pending',
                        'in_progress',
                        'delivered',
                        'completed',
                        'declined',
                        'cancelled'
                    )
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "order_items_money" CHECK (unit_price >= 0)
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "payments_money" CHECK (amount >= 0)
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "payments_status" CHECK (
                    status IN ('paid', 'needs_review', 'refunded', 'resolved')
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "reviews_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "sliders"
            ADD CONSTRAINT "sliders_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods"
            ADD CONSTRAINT "withdraw_methods_money" CHECK (
                    min >= 0
                    AND max >= min
                    AND charge BETWEEN 0 AND 100
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods"
            ADD CONSTRAINT "withdraw_methods_status" CHECK (status IN ('active', 'inactive'))
        `);
    await queryRunner.query(`
            ALTER TABLE "seller_applications"
            ADD CONSTRAINT "seller_applications_status" CHECK (status IN ('pending', 'approved', 'rejected'))
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "withdraws_money" CHECK (
                    amount > 0
                    AND charge >= 0
                )
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "withdraws_status" CHECK (status IN ('pending', 'paid', 'rejected'))
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_f70034063bf47f9a12b2b60389a" FOREIGN KEY ("coupon_slug") REFERENCES "coupons"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_0a5b33c5f710088eae8e5bb5be2" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f" FOREIGN KEY ("order_slug") REFERENCES "orders"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_2f122d8856f40e8c707906586d8" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_d4c3adf8ecc73ea1ea461b88756" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "subscribers"
            ADD CONSTRAINT "FK_48bfd3c326dc18a3dd95c4db000" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "FK_09997be8caef986adbd8be87d0c" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "FK_2ec3852930d3bf1979cf1b39f0a" FOREIGN KEY ("method_slug") REFERENCES "withdraw_methods"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    await queryRunner.query(
      `CREATE INDEX "products_name_search" ON "products" USING gin ("product_name" gin_trgm_ops)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "products_name_search"`);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "FK_2ec3852930d3bf1979cf1b39f0a"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "FK_09997be8caef986adbd8be87d0c"
        `);
    await queryRunner.query(`
            ALTER TABLE "subscribers" DROP CONSTRAINT "FK_48bfd3c326dc18a3dd95c4db000"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_d4c3adf8ecc73ea1ea461b88756"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_2f122d8856f40e8c707906586d8"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_0a5b33c5f710088eae8e5bb5be2"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_f70034063bf47f9a12b2b60389a"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "withdraws_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "withdraws_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "seller_applications" DROP CONSTRAINT "seller_applications_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods" DROP CONSTRAINT "withdraw_methods_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods" DROP CONSTRAINT "withdraw_methods_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "sliders" DROP CONSTRAINT "sliders_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "reviews_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "payments_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "payments_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "order_items_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "orders_order_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "orders_payment_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "orders_payment_method"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "orders_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "mega_categories" DROP CONSTRAINT "mega_categories_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "inventories" DROP CONSTRAINT "inventories_type"
        `);
    await queryRunner.query(`
            ALTER TABLE "flash_sales" DROP CONSTRAINT "flash_sales_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons" DROP CONSTRAINT "coupons_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons" DROP CONSTRAINT "coupons_amounts"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "products_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "products_approval_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "products_added_by"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "products_money"
        `);
    await queryRunner.query(`
            ALTER TABLE "sub_categories" DROP CONSTRAINT "sub_categories_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "categories" DROP CONSTRAINT "categories_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "brands" DROP CONSTRAINT "brands_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments" DROP CONSTRAINT "blog_comments_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "blogs" DROP CONSTRAINT "blogs_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_categories" DROP CONSTRAINT "blog_categories_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "advertisements" DROP CONSTRAINT "advertisements_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "users_role"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "users_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_f1f44b61ec310e20d2b1d6fd87"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_2ec3852930d3bf1979cf1b39f0"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_48bfd3c326dc18a3dd95c4db00"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_32b41cdb985a296213e9a928b5"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_2f122d8856f40e8c707906586d"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_28733a348c33b33b38e1d6faf9"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."orders_unpaid"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_f70034063bf47f9a12b2b60389"
        `);
    await queryRunner.query(`ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "blogs" ALTER COLUMN "is_show_homepage" TYPE character varying USING CASE WHEN "is_show_homepage" THEN 'yes' ELSE 'no' END`,
    );
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP COLUMN "status"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP COLUMN "charge"
        `);
    await queryRunner.query(`ALTER TABLE "withdraws" RENAME COLUMN "method_slug" TO "method"`);
    await queryRunner.query(`
            ALTER TABLE "blogs"
            ADD "category" character varying
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_be5b4109e914b47412d6b26b7a" ON "orders" USING btree ("user_slug")
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "FK_09997be8caef986adbd8be87d0c" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f" FOREIGN KEY ("order_slug") REFERENCES "orders"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
  }
}
