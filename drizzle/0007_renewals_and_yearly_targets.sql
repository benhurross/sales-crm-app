CREATE TABLE "producer_target" (
	"id" serial PRIMARY KEY NOT NULL,
	"producer_id" integer NOT NULL,
	"year" integer NOT NULL,
	"annual_target" numeric(15, 2) DEFAULT '0' NOT NULL,
	CONSTRAINT "producer_target_producerId_year_unique" UNIQUE("producer_id","year")
);
--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "policy_date" date;--> statement-breakpoint
UPDATE "lead" SET "policy_date" = "start_working_date";--> statement-breakpoint
ALTER TABLE "lead" ALTER COLUMN "policy_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "renewal_of_id" integer;--> statement-breakpoint
ALTER TABLE "producer_target" ADD CONSTRAINT "producer_target_producer_id_producer_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead" ADD CONSTRAINT "lead_renewal_of_id_lead_id_fk" FOREIGN KEY ("renewal_of_id") REFERENCES "public"."lead"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- the targets so far are the 2026 targets from the mastersheet
INSERT INTO "producer_target" ("producer_id", "year", "annual_target") SELECT "id", 2026, "annual_target" FROM "producer" WHERE "annual_target" > 0;--> statement-breakpoint
ALTER TABLE "producer" DROP COLUMN "annual_target";