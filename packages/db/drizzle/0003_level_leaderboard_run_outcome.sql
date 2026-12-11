ALTER TABLE "level_leaderboard_runs" ADD COLUMN "run_passed" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "level_leaderboard_runs" ADD COLUMN "run_duration_ms" integer;