import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotchPayProvider1795640000000 implements MigrationInterface {
  name = 'NotchPayProvider1795640000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."payments_provider_enum" ADD VALUE IF NOT EXISTS 'NOTCHPAY'`,
    );
  }

  public async down(): Promise<void> {
    // PostgreSQL does not support removing a value from an enum safely.
  }
}