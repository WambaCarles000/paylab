import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialPayment1795463109186 implements MigrationInterface {
    name = 'InitialPayment1795463109186'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_provider_enum" AS ENUM('FLUTTERWAVE')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" character varying NOT NULL, "amount" numeric(12,2) NOT NULL, "currency" character varying(3) NOT NULL DEFAULT 'XAF', "status" "public"."payments_status_enum" NOT NULL DEFAULT 'PENDING', "provider" "public"."payments_provider_enum" NOT NULL DEFAULT 'FLUTTERWAVE', "providerTransactionId" character varying, "checkoutUrl" text, "customerEmail" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_866ddee0e17d9385b4e3b86851d" UNIQUE ("reference"), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_provider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
    }

}
