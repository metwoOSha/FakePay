-- Any card number pays now: no declines to keep

-- DropForeignKey
ALTER TABLE "payment_attempts" DROP CONSTRAINT "payment_attempts_payment_id_fkey";

-- AlterTable
ALTER TABLE "payments" DROP COLUMN "failure_code";

-- DropTable
DROP TABLE "payment_attempts";

-- Old events of a kind that is never sent again
DELETE FROM "webhook_events" WHERE "type" = 'payment.failed';
