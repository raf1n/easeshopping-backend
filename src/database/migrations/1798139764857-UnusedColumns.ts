import { MigrationInterface, QueryRunner } from 'typeorm';

export class UnusedColumns1798139764857 implements MigrationInterface {
  name = 'UnusedColumns1798139764857';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "flash_sales" DROP COLUMN "sale_status"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP COLUMN "note"
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD "note" character varying
        `);
    await queryRunner.query(`
            ALTER TABLE "flash_sales"
            ADD "sale_status" character varying
        `);
  }
}
