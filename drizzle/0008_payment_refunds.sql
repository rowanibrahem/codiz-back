CREATE TYPE "public"."payment_type" AS ENUM('payment', 'refund');--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "type" "public"."payment_type" DEFAULT 'payment' NOT NULL;
