ALTER TABLE "users" ALTER COLUMN "avatar_initials" SET DEFAULT '';--> statement-breakpoint
UPDATE "users" SET "avatar_initials" = '' WHERE "avatar_initials" IS NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "avatar_initials" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
