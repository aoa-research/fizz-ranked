CREATE TABLE "level_leaderboard_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"level_code" text NOT NULL,
	"username" text NOT NULL,
	"points" integer NOT NULL,
	"accuracy_pct" real,
	"played_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "level_leaderboard_runs_level_code_idx" ON "level_leaderboard_runs" USING btree ("level_code");