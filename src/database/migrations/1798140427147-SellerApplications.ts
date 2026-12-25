import { MigrationInterface, QueryRunner } from 'typeorm';

export class SellerApplications1798140427147 implements MigrationInterface {
  name = 'SellerApplications1798140427147';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "seller_applications" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "slug" character varying NOT NULL,
                "user_slug" character varying NOT NULL,
                "email" character varying NOT NULL,
                "full_name" character varying NOT NULL,
                "phone" character varying NOT NULL,
                "avatar" character varying,
                "shop" jsonb NOT NULL,
                "status" character varying NOT NULL DEFAULT 'pending',
                CONSTRAINT "UQ_2bddb3b5f42fc8b0167f7d89254" UNIQUE ("slug"),
                CONSTRAINT "UQ_053ac94ceaf0f6947a417a7d447" UNIQUE ("user_slug"),
                CONSTRAINT "REL_053ac94ceaf0f6947a417a7d44" UNIQUE ("user_slug"),
                CONSTRAINT "PK_203be9b9b1f8ff560e8af1f90a5" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_2c6b7afed8e0d1698bfdd8e6bb" ON "seller_applications" ("status")
        `);
    await queryRunner.query(`
            ALTER TABLE "seller_applications"
            ADD CONSTRAINT "FK_053ac94ceaf0f6947a417a7d447" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "seller_applications" DROP CONSTRAINT "FK_053ac94ceaf0f6947a417a7d447"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_2c6b7afed8e0d1698bfdd8e6bb"
        `);
    await queryRunner.query(`
            DROP TABLE "seller_applications"
        `);
  }
}
