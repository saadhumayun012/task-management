ALTER TABLE "user_settings" ADD COLUMN "shield_pin_hash" text;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "shield_pin_reset" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "shield_failed_tries" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "shield_retry_at" timestamp with time zone;