CREATE TABLE "admin_sessions" (
	"token_hash" text PRIMARY KEY,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "music_genres" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"name_key" text NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE INDEX "admin_sessions_expires_at_idx" ON "admin_sessions" ("expires_at");