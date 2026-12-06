CREATE TYPE "public"."task_layout" AS ENUM('list', 'grid');--> statement-breakpoint
ALTER TYPE "public"."group_by" ADD VALUE 'none';--> statement-breakpoint
ALTER TYPE "public"."group_by" ADD VALUE 'list';--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "default_layout" "task_layout" DEFAULT 'list' NOT NULL;