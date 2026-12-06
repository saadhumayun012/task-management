DROP TABLE "push_subscription" CASCADE;--> statement-breakpoint
DROP INDEX "reminder_due_idx";--> statement-breakpoint
CREATE INDEX "reminder_live_idx" ON "reminder" USING btree ("remind_at") WHERE "reminder"."dismissed_at" is null;--> statement-breakpoint
ALTER TABLE "reminder" DROP COLUMN "sent_at";