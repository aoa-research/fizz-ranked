CREATE TABLE "newsletter_subscribers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"email_normalized" text NOT NULL,
	"status" text DEFAULT 'SUBSCRIBED' NOT NULL,
	"source" text DEFAULT 'web-home' NOT NULL,
	"referrer" text,
	"user_agent" text,
	"ip_hash" char(64),
	"notified_at" timestamp with time zone,
	"welcome_sent_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "newsletter_subscribers_email_normalized_uidx" ON "newsletter_subscribers" USING btree ("email_normalized");