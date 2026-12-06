CREATE TYPE "public"."time_format" AS ENUM('12h', '24h');--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "time_format" time_format DEFAULT '12h' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "default_list_id" uuid;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "default_reminder_minutes" integer;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "morning_time" time DEFAULT '09:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_default_list_id_list_id_fk" FOREIGN KEY ("default_list_id") REFERENCES "public"."list"("id") ON DELETE set null ON UPDATE no action;