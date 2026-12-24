import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1798136042085 implements MigrationInterface {
  name = 'InitialSchema1798136042085';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "email" character varying NOT NULL,
                "user_email" character varying,
                "full_name" character varying,
                "phone" character varying,
                "avatar" character varying,
                "role" character varying NOT NULL DEFAULT 'buyer',
                "status" character varying NOT NULL DEFAULT 'active',
                "token_type" character varying,
                "address" jsonb,
                "shop" jsonb,
                CONSTRAINT "UQ_bc0c27d77ee64f0a097a5c269b3" UNIQUE ("slug"),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_643a0bfb9391001cf11e581bdd" ON "users" ("user_email")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_ace513fa30d485cfd25c11a9e4" ON "users" ("role")
        `);
    await queryRunner.query(`
            CREATE TABLE "addresses" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "name" character varying,
                "email" character varying,
                "phone" character varying,
                "country" character varying,
                "division" character varying,
                "district" character varying,
                "thana" character varying,
                "address" character varying,
                CONSTRAINT "UQ_6b3930f3820bd9fff65cc1c03e5" UNIQUE ("slug"),
                CONSTRAINT "PK_745d8f43d3af10ab8247465e450" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_80c31a639422e8612051f6bb39" ON "addresses" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "advertisements" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "ad_name" character varying NOT NULL,
                "ad_image" character varying,
                "title" character varying,
                "title_one" character varying,
                "title_two" character varying,
                "badge" character varying,
                "category_link" character varying,
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_f817913e4944f6f152443b540fa" UNIQUE ("slug"),
                CONSTRAINT "UQ_0077fd1b0257b48c8ead7e3e58d" UNIQUE ("ad_name"),
                CONSTRAINT "PK_4818a08332624787e5b2bf82302" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "blog_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "name" character varying NOT NULL,
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_903a6ea496e83ba9bec10af5835" UNIQUE ("slug"),
                CONSTRAINT "PK_1056d6faca26b9957f5d26e6572" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "blogs" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "title" character varying NOT NULL,
                "category_slug" character varying,
                "category" character varying,
                "image_url" character varying,
                "description" character varying,
                "long_description" character varying,
                "is_show_homepage" character varying,
                "status" character varying NOT NULL DEFAULT 'active',
                "seo_title" character varying,
                "seo_description" character varying,
                "post_by" character varying,
                CONSTRAINT "UQ_7b18faaddd461656ff66f32e2d7" UNIQUE ("slug"),
                CONSTRAINT "PK_e113335f11c926da929a625f118" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_64eca1df968be7fea6c4953205" ON "blogs" ("category_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "blog_comments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "blog_slug" character varying NOT NULL,
                "user_slug" character varying,
                "name" character varying,
                "email" character varying,
                "avatar" character varying,
                "comment" character varying NOT NULL,
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_01be200126c6fc89738eb08f49f" UNIQUE ("slug"),
                CONSTRAINT "PK_b478aaeecf38441a25739aa9610" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_79d83bc0421cb052376e648569" ON "blog_comments" ("blog_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_9337a015556290ce7dd1445099" ON "blog_comments" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "brands" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "name" character varying NOT NULL,
                "logo" character varying,
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_b15428f362be2200922952dc268" UNIQUE ("slug"),
                CONSTRAINT "PK_b0c437120b624da1034a81fc561" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "cat_slug" character varying NOT NULL,
                "cat_name" character varying NOT NULL,
                "cat_image" character varying,
                "cat_status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_6a81684869fcd84f0c197bf991e" UNIQUE ("cat_slug"),
                CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "sub_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "cat_slug" character varying NOT NULL,
                "subcat_name" character varying NOT NULL,
                "subcat_status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_a8e238bdcdc2df32eac3c8edc9e" UNIQUE ("slug"),
                CONSTRAINT "PK_f319b046685c0e07287e76c5ab1" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_6514126a6b7131567ceb405fda" ON "sub_categories" ("cat_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "products" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "product_name" character varying NOT NULL,
                "cat_slug" character varying NOT NULL,
                "sub_cat_slug" character varying,
                "brand_slug" character varying,
                "seller_slug" character varying,
                "price" numeric(12, 2) NOT NULL,
                "offer_price" numeric(12, 2),
                "stock" integer NOT NULL DEFAULT '0',
                "weight" double precision,
                "description" character varying NOT NULL,
                "image_url" jsonb NOT NULL DEFAULT '[]',
                "seo_title" character varying,
                "seo_description" character varying,
                "is_top_product" boolean NOT NULL DEFAULT false,
                "is_new_arrival" boolean NOT NULL DEFAULT false,
                "is_best_product" boolean NOT NULL DEFAULT false,
                "is_featured" boolean NOT NULL DEFAULT false,
                "is_popular" boolean NOT NULL DEFAULT false,
                "status" character varying NOT NULL DEFAULT 'active',
                "approval_status" character varying NOT NULL DEFAULT 'pending',
                "added_by" character varying NOT NULL DEFAULT 'admin',
                "rating" double precision NOT NULL DEFAULT '0',
                CONSTRAINT "UQ_464f927ae360106b783ed0b4106" UNIQUE ("slug"),
                CONSTRAINT "products_stock_not_negative" CHECK (stock >= 0),
                CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_820fd18aa22ff4f69ed62bceac" ON "products" ("cat_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_b8b4f52271e167715dc25d7f5d" ON "products" ("sub_cat_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_dc6daea242bf86892263c0acbe" ON "products" ("brand_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_303489084ad73314de37aa741e" ON "products" ("seller_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_1846199852a695713b1f8f5e9a" ON "products" ("status")
        `);
    await queryRunner.query(`
            CREATE TABLE "cart_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "product_slug" character varying NOT NULL,
                "quantity" integer NOT NULL DEFAULT '1',
                CONSTRAINT "UQ_db997fee913e39c834dac11d1b2" UNIQUE ("slug"),
                CONSTRAINT "UQ_0ccb8be4348f8306d4cd25d074c" UNIQUE ("user_slug", "product_slug"),
                CONSTRAINT "cart_items_quantity_positive" CHECK (quantity > 0),
                CONSTRAINT "PK_6fccf5ec03c172d27a28a82928b" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_2d04c57e49ed7d419fc6685438" ON "cart_items" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "coupons" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "name" character varying NOT NULL,
                "code" character varying NOT NULL,
                "discount" jsonb NOT NULL,
                "items_number" integer NOT NULL,
                "apply_qty" integer NOT NULL DEFAULT '0',
                "expired_date" character varying NOT NULL,
                "minimum_purchase" numeric(12, 2) NOT NULL DEFAULT '0',
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_ab4b1bc04edd35aeb44468e38dc" UNIQUE ("slug"),
                CONSTRAINT "UQ_e025109230e82925843f2a14c48" UNIQUE ("code"),
                CONSTRAINT "PK_d7ea8864a0150183770f3e9a8cb" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "featured_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "cat_name" character varying NOT NULL,
                "cat_slug" character varying NOT NULL,
                "image" character varying,
                CONSTRAINT "UQ_4f085e036168ec2d9609a0fa9fd" UNIQUE ("slug"),
                CONSTRAINT "PK_211da91d9b63632dc2af79a99b3" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_06a49b95c76a73b0dd4f54191b" ON "featured_categories" ("cat_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "flash_sales" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "name" character varying,
                "product_slug" character varying,
                "status" character varying,
                "image_home" character varying,
                "image_flash" character varying,
                "time" character varying,
                "title" character varying,
                "offer" character varying,
                "sale_status" character varying,
                CONSTRAINT "UQ_5f3d215802d8eee82b3557da3ad" UNIQUE ("slug"),
                CONSTRAINT "UQ_246eb3ece759362da7f33d19d6d" UNIQUE ("name"),
                CONSTRAINT "UQ_06b057bc8eb594069fc2fc12a84" UNIQUE ("product_slug"),
                CONSTRAINT "PK_70299593044ffcba05cc30b97dc" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "inventories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "product_slug" character varying NOT NULL,
                "quantity" integer NOT NULL,
                "type" character varying NOT NULL,
                CONSTRAINT "UQ_736845a45d68f9401b04f1ad22d" UNIQUE ("slug"),
                CONSTRAINT "inventories_quantity_positive" CHECK (quantity > 0),
                CONSTRAINT "PK_7b1946392ffdcb50cfc6ac78c0e" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_1a6e4182ad9314f80fdb0d903d" ON "inventories" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "mega_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "cat_name" character varying,
                "cat_slug" character varying NOT NULL,
                "serial" integer NOT NULL DEFAULT '0',
                "sub_cat_list" jsonb NOT NULL DEFAULT '[]',
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_42d5195ef2844bf9c4d954d9524" UNIQUE ("slug"),
                CONSTRAINT "PK_00f483c0a46c65eb045262cb433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_005223431f5c0f2613474e9940" ON "mega_categories" ("cat_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "orders" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "sub_total" numeric(12, 2) NOT NULL,
                "discount" numeric(12, 2) NOT NULL,
                "shipping_cost" numeric(12, 2) NOT NULL,
                "total" numeric(12, 2) NOT NULL,
                "coupon_slug" character varying,
                "payment_method" character varying NOT NULL,
                "transaction_id" character varying NOT NULL,
                "order_status" character varying NOT NULL DEFAULT 'pending',
                "payment_status" character varying NOT NULL DEFAULT 'pending',
                "address" jsonb NOT NULL,
                "stock_released" boolean NOT NULL DEFAULT false,
                CONSTRAINT "UQ_6edff0306c4fc27fa13249e57d1" UNIQUE ("slug"),
                CONSTRAINT "UQ_4547f22852bd9778b54dafe30e5" UNIQUE ("transaction_id"),
                CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_be5b4109e914b47412d6b26b7a" ON "orders" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_176a8cfec69d0e1b0b8387b879" ON "orders" ("order_status")
        `);
    await queryRunner.query(`
            CREATE TABLE "order_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "order_slug" character varying NOT NULL,
                "product_slug" character varying,
                "seller_slug" character varying,
                "quantity" integer NOT NULL,
                "unit_price" numeric(12, 2) NOT NULL,
                "snapshot" jsonb NOT NULL,
                CONSTRAINT "order_items_quantity_positive" CHECK (quantity > 0),
                CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_bf89e76f8cee748d6ae51d3069" ON "order_items" ("order_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_19b20cf8998e3eb4355891e715" ON "order_items" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_0a5b33c5f710088eae8e5bb5be" ON "order_items" ("seller_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "payments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "order_slug" character varying,
                "user_slug" character varying,
                "payment_method" character varying NOT NULL,
                "transaction_id" character varying NOT NULL,
                "val_id" character varying,
                "amount" numeric(12, 2) NOT NULL,
                "currency" character varying NOT NULL,
                "status" character varying NOT NULL,
                "note" character varying,
                CONSTRAINT "UQ_d6ac85f4132132f2c8835c469c9" UNIQUE ("val_id"),
                CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_3a518949ef98ad3afc9b4569f3" ON "payments" ("order_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_3c324ca49dabde7ffc0ef64675" ON "payments" ("transaction_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "popular_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "cat_image" character varying,
                "cat_slug" character varying NOT NULL,
                CONSTRAINT "UQ_dd52722e2eefcccc83cb6737354" UNIQUE ("slug"),
                CONSTRAINT "PK_964d94933b620cf34e7d55ba4f4" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_62569096a2fc4ffc1ec585d280" ON "popular_categories" ("cat_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "reported_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "product_slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "title" character varying,
                "note" character varying,
                CONSTRAINT "UQ_d1da11749fbcdcff8a48dc832dd" UNIQUE ("slug"),
                CONSTRAINT "PK_20201931f197dca05303dd1a35f" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_fe3e6977e49d4f7bfd52a836d1" ON "reported_items" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_d71ab0743c11488f84e54aa6d7" ON "reported_items" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "reviews" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "order_slug" character varying,
                "user_slug" character varying NOT NULL,
                "product_slug" character varying NOT NULL,
                "seller_slug" character varying,
                "name" character varying,
                "message" character varying,
                "rating" integer NOT NULL,
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_1dab1e4a2d2c7d864f827a30b89" UNIQUE ("slug"),
                CONSTRAINT "UQ_e02f5f6b6603a0d8a49d2e6fefb" UNIQUE ("order_slug", "product_slug"),
                CONSTRAINT "reviews_rating_range" CHECK (
                    rating BETWEEN 1 AND 5
                ),
                CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_50d384ecc7d3460d73d8815979" ON "reviews" ("order_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_66e68f9f0c3eacb2395a5bd645" ON "reviews" ("user_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_1fd2648423ea69c6bc650d3335" ON "reviews" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_d4c3adf8ecc73ea1ea461b8875" ON "reviews" ("seller_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "seo" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "topic" character varying NOT NULL,
                "seo_title" character varying,
                "seo_description" character varying,
                CONSTRAINT "UQ_965d4f6cf01ba94b687ffdf628c" UNIQUE ("slug"),
                CONSTRAINT "UQ_06ff6baa65a4faf032f763c9d4a" UNIQUE ("topic"),
                CONSTRAINT "PK_1f4d901235e446a56be49bde191" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "sliders" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "image" character varying,
                "badge" character varying,
                "title_one" character varying,
                "title_two" character varying,
                "product_link" character varying,
                "serial" integer NOT NULL DEFAULT '0',
                "status" character varying NOT NULL DEFAULT 'active',
                CONSTRAINT "UQ_4588d35ddb33ee7fc11c870c705" UNIQUE ("slug"),
                CONSTRAINT "PK_fc605f415269f62f152135843ab" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "subscribers" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "email" character varying NOT NULL,
                "verified" boolean NOT NULL DEFAULT false,
                "user_slug" character varying,
                CONSTRAINT "UQ_23d479fa02c14368b27971fe51f" UNIQUE ("slug"),
                CONSTRAINT "UQ_1a7163c08f0e57bd1c9821508b1" UNIQUE ("email"),
                CONSTRAINT "PK_cbe0a7a9256c826f403c0236b67" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "wishlist_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "wishlist_slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "product_slug" character varying NOT NULL,
                CONSTRAINT "UQ_117ac8a189cc035794f0af43595" UNIQUE ("wishlist_slug"),
                CONSTRAINT "UQ_48132869987fe5092f669360a6f" UNIQUE ("user_slug", "product_slug"),
                CONSTRAINT "PK_0bd52924a97cda208ed2a07bd69" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_9a5ba77805cb9c2d9f1d2198da" ON "wishlist_items" ("product_slug")
        `);
    await queryRunner.query(`
            CREATE TABLE "withdraw_methods" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "name" character varying NOT NULL,
                "min" numeric(12, 2) NOT NULL,
                "max" numeric(12, 2) NOT NULL,
                "charge" numeric(12, 2) NOT NULL DEFAULT '0',
                "status" character varying NOT NULL DEFAULT 'inactive',
                "description" character varying,
                CONSTRAINT "UQ_3ba64280117ab2f53e67cb4c9b3" UNIQUE ("slug"),
                CONSTRAINT "PK_6f4e45711ff2e9cf5b368465d98" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "withdraws" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "seller_slug" character varying NOT NULL,
                "method" character varying NOT NULL,
                "amount" numeric(12, 2) NOT NULL,
                "information" character varying,
                CONSTRAINT "UQ_369a92edb7180b731ae963af9d2" UNIQUE ("slug"),
                CONSTRAINT "PK_f4fdb46314be0e41de7da92f63c" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_09997be8caef986adbd8be87d0" ON "withdraws" ("seller_slug")
        `);
    await queryRunner.query(`
            ALTER TABLE "addresses"
            ADD CONSTRAINT "FK_80c31a639422e8612051f6bb394" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "blogs"
            ADD CONSTRAINT "FK_64eca1df968be7fea6c49532051" FOREIGN KEY ("category_slug") REFERENCES "blog_categories"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments"
            ADD CONSTRAINT "FK_79d83bc0421cb052376e6485690" FOREIGN KEY ("blog_slug") REFERENCES "blogs"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments"
            ADD CONSTRAINT "FK_9337a015556290ce7dd1445099f" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "sub_categories"
            ADD CONSTRAINT "FK_6514126a6b7131567ceb405fda3" FOREIGN KEY ("cat_slug") REFERENCES "categories"("cat_slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "FK_820fd18aa22ff4f69ed62bceac4" FOREIGN KEY ("cat_slug") REFERENCES "categories"("cat_slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "FK_b8b4f52271e167715dc25d7f5de" FOREIGN KEY ("sub_cat_slug") REFERENCES "sub_categories"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "FK_dc6daea242bf86892263c0acbe3" FOREIGN KEY ("brand_slug") REFERENCES "brands"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD CONSTRAINT "FK_303489084ad73314de37aa741eb" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items"
            ADD CONSTRAINT "FK_4f7681733df7a4a5b8e0e567a12" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items"
            ADD CONSTRAINT "FK_2d04c57e49ed7d419fc66854387" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "featured_categories"
            ADD CONSTRAINT "FK_06a49b95c76a73b0dd4f54191b2" FOREIGN KEY ("cat_slug") REFERENCES "categories"("cat_slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "flash_sales"
            ADD CONSTRAINT "FK_06b057bc8eb594069fc2fc12a84" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "inventories"
            ADD CONSTRAINT "FK_1a6e4182ad9314f80fdb0d903dd" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "mega_categories"
            ADD CONSTRAINT "FK_005223431f5c0f2613474e99407" FOREIGN KEY ("cat_slug") REFERENCES "categories"("cat_slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_be5b4109e914b47412d6b26b7a5" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_bf89e76f8cee748d6ae51d30698" FOREIGN KEY ("order_slug") REFERENCES "orders"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_19b20cf8998e3eb4355891e7151" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f" FOREIGN KEY ("order_slug") REFERENCES "orders"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "popular_categories"
            ADD CONSTRAINT "FK_62569096a2fc4ffc1ec585d280c" FOREIGN KEY ("cat_slug") REFERENCES "categories"("cat_slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reported_items"
            ADD CONSTRAINT "FK_fe3e6977e49d4f7bfd52a836d15" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reported_items"
            ADD CONSTRAINT "FK_d71ab0743c11488f84e54aa6d7b" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_50d384ecc7d3460d73d8815979b" FOREIGN KEY ("order_slug") REFERENCES "orders"("slug") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_1fd2648423ea69c6bc650d3335d" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "wishlist_items"
            ADD CONSTRAINT "FK_2c7db32c70e9708caa9fd8a5b80" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "wishlist_items"
            ADD CONSTRAINT "FK_9a5ba77805cb9c2d9f1d2198da4" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraws"
            ADD CONSTRAINT "FK_09997be8caef986adbd8be87d0c" FOREIGN KEY ("seller_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "withdraws" DROP CONSTRAINT "FK_09997be8caef986adbd8be87d0c"
        `);
    await queryRunner.query(`
            ALTER TABLE "wishlist_items" DROP CONSTRAINT "FK_9a5ba77805cb9c2d9f1d2198da4"
        `);
    await queryRunner.query(`
            ALTER TABLE "wishlist_items" DROP CONSTRAINT "FK_2c7db32c70e9708caa9fd8a5b80"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_1fd2648423ea69c6bc650d3335d"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454"
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_50d384ecc7d3460d73d8815979b"
        `);
    await queryRunner.query(`
            ALTER TABLE "reported_items" DROP CONSTRAINT "FK_d71ab0743c11488f84e54aa6d7b"
        `);
    await queryRunner.query(`
            ALTER TABLE "reported_items" DROP CONSTRAINT "FK_fe3e6977e49d4f7bfd52a836d15"
        `);
    await queryRunner.query(`
            ALTER TABLE "popular_categories" DROP CONSTRAINT "FK_62569096a2fc4ffc1ec585d280c"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_3a518949ef98ad3afc9b4569f3f"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_19b20cf8998e3eb4355891e7151"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_bf89e76f8cee748d6ae51d30698"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_be5b4109e914b47412d6b26b7a5"
        `);
    await queryRunner.query(`
            ALTER TABLE "mega_categories" DROP CONSTRAINT "FK_005223431f5c0f2613474e99407"
        `);
    await queryRunner.query(`
            ALTER TABLE "inventories" DROP CONSTRAINT "FK_1a6e4182ad9314f80fdb0d903dd"
        `);
    await queryRunner.query(`
            ALTER TABLE "flash_sales" DROP CONSTRAINT "FK_06b057bc8eb594069fc2fc12a84"
        `);
    await queryRunner.query(`
            ALTER TABLE "featured_categories" DROP CONSTRAINT "FK_06a49b95c76a73b0dd4f54191b2"
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items" DROP CONSTRAINT "FK_2d04c57e49ed7d419fc66854387"
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items" DROP CONSTRAINT "FK_4f7681733df7a4a5b8e0e567a12"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "FK_303489084ad73314de37aa741eb"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "FK_dc6daea242bf86892263c0acbe3"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "FK_b8b4f52271e167715dc25d7f5de"
        `);
    await queryRunner.query(`
            ALTER TABLE "products" DROP CONSTRAINT "FK_820fd18aa22ff4f69ed62bceac4"
        `);
    await queryRunner.query(`
            ALTER TABLE "sub_categories" DROP CONSTRAINT "FK_6514126a6b7131567ceb405fda3"
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments" DROP CONSTRAINT "FK_9337a015556290ce7dd1445099f"
        `);
    await queryRunner.query(`
            ALTER TABLE "blog_comments" DROP CONSTRAINT "FK_79d83bc0421cb052376e6485690"
        `);
    await queryRunner.query(`
            ALTER TABLE "blogs" DROP CONSTRAINT "FK_64eca1df968be7fea6c49532051"
        `);
    await queryRunner.query(`
            ALTER TABLE "addresses" DROP CONSTRAINT "FK_80c31a639422e8612051f6bb394"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_09997be8caef986adbd8be87d0"
        `);
    await queryRunner.query(`
            DROP TABLE "withdraws"
        `);
    await queryRunner.query(`
            DROP TABLE "withdraw_methods"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_9a5ba77805cb9c2d9f1d2198da"
        `);
    await queryRunner.query(`
            DROP TABLE "wishlist_items"
        `);
    await queryRunner.query(`
            DROP TABLE "subscribers"
        `);
    await queryRunner.query(`
            DROP TABLE "sliders"
        `);
    await queryRunner.query(`
            DROP TABLE "seo"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_d4c3adf8ecc73ea1ea461b8875"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_1fd2648423ea69c6bc650d3335"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_66e68f9f0c3eacb2395a5bd645"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_50d384ecc7d3460d73d8815979"
        `);
    await queryRunner.query(`
            DROP TABLE "reviews"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_d71ab0743c11488f84e54aa6d7"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_fe3e6977e49d4f7bfd52a836d1"
        `);
    await queryRunner.query(`
            DROP TABLE "reported_items"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_62569096a2fc4ffc1ec585d280"
        `);
    await queryRunner.query(`
            DROP TABLE "popular_categories"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_3c324ca49dabde7ffc0ef64675"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_3a518949ef98ad3afc9b4569f3"
        `);
    await queryRunner.query(`
            DROP TABLE "payments"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_0a5b33c5f710088eae8e5bb5be"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_19b20cf8998e3eb4355891e715"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_bf89e76f8cee748d6ae51d3069"
        `);
    await queryRunner.query(`
            DROP TABLE "order_items"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_176a8cfec69d0e1b0b8387b879"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_be5b4109e914b47412d6b26b7a"
        `);
    await queryRunner.query(`
            DROP TABLE "orders"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_005223431f5c0f2613474e9940"
        `);
    await queryRunner.query(`
            DROP TABLE "mega_categories"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_1a6e4182ad9314f80fdb0d903d"
        `);
    await queryRunner.query(`
            DROP TABLE "inventories"
        `);
    await queryRunner.query(`
            DROP TABLE "flash_sales"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_06a49b95c76a73b0dd4f54191b"
        `);
    await queryRunner.query(`
            DROP TABLE "featured_categories"
        `);
    await queryRunner.query(`
            DROP TABLE "coupons"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_2d04c57e49ed7d419fc6685438"
        `);
    await queryRunner.query(`
            DROP TABLE "cart_items"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_1846199852a695713b1f8f5e9a"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_303489084ad73314de37aa741e"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_dc6daea242bf86892263c0acbe"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_b8b4f52271e167715dc25d7f5d"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_820fd18aa22ff4f69ed62bceac"
        `);
    await queryRunner.query(`
            DROP TABLE "products"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_6514126a6b7131567ceb405fda"
        `);
    await queryRunner.query(`
            DROP TABLE "sub_categories"
        `);
    await queryRunner.query(`
            DROP TABLE "categories"
        `);
    await queryRunner.query(`
            DROP TABLE "brands"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_9337a015556290ce7dd1445099"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_79d83bc0421cb052376e648569"
        `);
    await queryRunner.query(`
            DROP TABLE "blog_comments"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_64eca1df968be7fea6c4953205"
        `);
    await queryRunner.query(`
            DROP TABLE "blogs"
        `);
    await queryRunner.query(`
            DROP TABLE "blog_categories"
        `);
    await queryRunner.query(`
            DROP TABLE "advertisements"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_80c31a639422e8612051f6bb39"
        `);
    await queryRunner.query(`
            DROP TABLE "addresses"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_ace513fa30d485cfd25c11a9e4"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_643a0bfb9391001cf11e581bdd"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
  }
}
