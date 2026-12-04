import { MigrationInterface, QueryRunner } from 'typeorm';

export class MonetbilPaymentFields1795630000000
  implements MigrationInterface
{
  name = 'MonetbilPaymentFields1795630000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."payments_status_enum" ADD VALUE IF NOT EXISTS 'SUCCESS'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."payments_status_enum" ADD VALUE IF NOT EXISTS 'EXPIRED'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."payments_provider_enum" ADD VALUE IF NOT EXISTS 'MONETBIL'`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD "customerPhone" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD "operator" character varying(32)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "operator"`);
    await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "customerPhone"`);
  }
}