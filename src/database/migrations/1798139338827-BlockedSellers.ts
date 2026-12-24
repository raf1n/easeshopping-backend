import { MigrationInterface, QueryRunner } from 'typeorm';

export class BlockedSellers1798139338827 implements MigrationInterface {
  name = 'BlockedSellers1798139338827';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "products"
            ADD "is_seller_blocked" boolean NOT NULL DEFAULT false
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "products" DROP COLUMN "is_seller_blocked"
        `);
  }
}
