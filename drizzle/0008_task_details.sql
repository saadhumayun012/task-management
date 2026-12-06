DROP TABLE "task_step" CASCADE;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "hidden_task_details" text[] DEFAULT '{}'::text[] NOT NULL;