CREATE TYPE "public"."deck_language" AS ENUM('en', 'ar');--> statement-breakpoint
CREATE TYPE "public"."presentation_status" AS ENUM('generating', 'failed', 'review', 'approved');--> statement-breakpoint
CREATE TABLE "presentation" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"language" "deck_language" NOT NULL,
	"status" "presentation_status" DEFAULT 'generating' NOT NULL,
	"brief" jsonb NOT NULL,
	"error" text,
	"improved" boolean DEFAULT false NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"requested_by" text,
	"reviewed_by" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "presentation_leadId_language_unique" UNIQUE("lead_id","language")
);
--> statement-breakpoint
ALTER TABLE "presentation" ADD CONSTRAINT "presentation_lead_id_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."lead"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presentation" ADD CONSTRAINT "presentation_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presentation" ADD CONSTRAINT "presentation_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;