import { MigrationInterface, QueryRunner } from 'typeorm';

export class StricterRules1798140788646 implements MigrationInterface {
  name = 'StricterRules1798140788646';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454"
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons"
            ALTER COLUMN "expired_date" TYPE date USING LEFT("expired_date", 10)::date
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods"
            ALTER COLUMN "status"
            SET DEFAULT 'active'
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "reviews" DROP CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454"
        `);
    await queryRunner.query(`
            ALTER TABLE "withdraw_methods"
            ALTER COLUMN "status"
            SET DEFAULT 'inactive'
        `);
    await queryRunner.query(`
            ALTER TABLE "coupons"
            ALTER COLUMN "expired_date" TYPE character varying
        `);
    await queryRunner.query(`
            ALTER TABLE "reviews"
            ADD CONSTRAINT "FK_66e68f9f0c3eacb2395a5bd6454" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }
}
