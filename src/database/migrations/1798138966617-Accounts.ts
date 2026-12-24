import { MigrationInterface, QueryRunner } from 'typeorm';

export class Accounts1798138966617 implements MigrationInterface {
  name = 'Accounts1798138966617';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "email_tokens" (
                "id" character varying NOT NULL,
                "purpose" character varying NOT NULL,
                "user_id" character varying NOT NULL,
                "email" character varying NOT NULL,
                "fingerprint" character varying,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "PK_08abb3fa348e894c274a6730d35" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_0d750a4fa811d331a4bd011674" ON "email_tokens" ("expires_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_521a04356be22826b6d5013cb2" ON "email_tokens" ("user_id", "purpose")
        `);
    await queryRunner.query(`
            CREATE TABLE "passwords" (
                "user_id" uuid NOT NULL,
                "hash" character varying NOT NULL,
                CONSTRAINT "PK_72ee375de524a1d87396f4f2a02" PRIMARY KEY ("user_id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "refresh_tokens" (
                "id" character varying NOT NULL,
                "family_id" character varying NOT NULL,
                "user_id" character varying NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "family_expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "used_at" TIMESTAMP WITH TIME ZONE,
                "revoked" boolean NOT NULL DEFAULT false,
                "claims" jsonb,
                CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_d5e27da0cd39bc3bb2811fc8ba" ON "refresh_tokens" ("family_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_3ddc983c5f7bcf132fd8732c3f" ON "refresh_tokens" ("user_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_3f492179ef63b0fefd1d13209c" ON "refresh_tokens" ("family_expires_at")
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD "email_verified" boolean NOT NULL DEFAULT false
        `);
    await queryRunner.query(`
            ALTER TABLE "passwords"
            ADD CONSTRAINT "FK_72ee375de524a1d87396f4f2a02" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "passwords" DROP CONSTRAINT "FK_72ee375de524a1d87396f4f2a02"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "email_verified"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_3f492179ef63b0fefd1d13209c"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_3ddc983c5f7bcf132fd8732c3f"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_d5e27da0cd39bc3bb2811fc8ba"
        `);
    await queryRunner.query(`
            DROP TABLE "refresh_tokens"
        `);
    await queryRunner.query(`
            DROP TABLE "passwords"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_521a04356be22826b6d5013cb2"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_0d750a4fa811d331a4bd011674"
        `);
    await queryRunner.query(`
            DROP TABLE "email_tokens"
        `);
  }
}
