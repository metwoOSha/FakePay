-- Merchants become projects: same rows, new names

-- RenameTable
ALTER TABLE "merchants" RENAME TO "projects";
ALTER TABLE "projects" RENAME CONSTRAINT "merchants_pkey" TO "projects_pkey";
ALTER INDEX "merchants_api_key_hash_key" RENAME TO "projects_api_key_hash_key";

-- RenameColumn
ALTER TABLE "payments" RENAME COLUMN "merchant_id" TO "project_id";
ALTER TABLE "webhook_events" RENAME COLUMN "merchant_id" TO "project_id";

-- RenameForeignKey
ALTER TABLE "payments" RENAME CONSTRAINT "payments_merchant_id_fkey" TO "payments_project_id_fkey";
ALTER TABLE "webhook_events" RENAME CONSTRAINT "webhook_events_merchant_id_fkey" TO "webhook_events_project_id_fkey";

-- RenameIndex
ALTER INDEX "payments_merchant_id_created_at_idx" RENAME TO "payments_project_id_created_at_idx";
ALTER INDEX "payments_merchant_id_idempotency_key_key" RENAME TO "payments_project_id_idempotency_key_key";
ALTER INDEX "webhook_events_merchant_id_created_at_idx" RENAME TO "webhook_events_project_id_created_at_idx";
