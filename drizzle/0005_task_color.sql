CREATE TYPE "public"."task_color" AS ENUM('rose', 'peach', 'sand', 'mint', 'sky', 'lavender');--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "color" "task_color";