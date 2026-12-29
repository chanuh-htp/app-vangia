CREATE TABLE "listings" (
	"id" text PRIMARY KEY NOT NULL,
	"contract_code" text NOT NULL,
	"title" text NOT NULL,
	"segment" integer,
	"property_type" text NOT NULL,
	"floors" integer,
	"width_m" double precision,
	"price_billion" double precision,
	"price_before" double precision,
	"area_m2" double precision,
	"unit_price" double precision,
	"province" text NOT NULL,
	"ward" text NOT NULL,
	"street" text NOT NULL,
	"address" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"contact_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"monthly_rent" double precision,
	"legal_status" text NOT NULL,
	"road_warning" boolean NOT NULL,
	"description" text NOT NULL,
	"images" text[] NOT NULL,
	"warnings" text[] NOT NULL,
	"raw" jsonb NOT NULL,
	"search_text" text NOT NULL,
	"content_hash" text NOT NULL,
	"source_index" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"finished_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ok" boolean NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"inserted" integer DEFAULT 0 NOT NULL,
	"updated" integer DEFAULT 0 NOT NULL,
	"deactivated" integer DEFAULT 0 NOT NULL,
	"skipped" integer DEFAULT 0 NOT NULL,
	"file_hash" text DEFAULT '' NOT NULL,
	"message" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"token_version" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE INDEX "listings_new_idx" ON "listings" USING btree ("is_active","first_seen_at" DESC NULLS LAST,"source_index");--> statement-breakpoint
CREATE INDEX "listings_area_idx" ON "listings" USING btree ("is_active","province","ward");--> statement-breakpoint
CREATE INDEX "listings_type_idx" ON "listings" USING btree ("is_active","property_type");--> statement-breakpoint
CREATE INDEX "listings_price_idx" ON "listings" USING btree ("is_active","price_billion");