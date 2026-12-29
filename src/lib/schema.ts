import {
  boolean, doublePrecision, index, integer, jsonb, pgTable, serial, text, timestamp,
} from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });

export const listings = pgTable("listings", {
  id: text("id").primaryKey(),
  contractCode: text("contract_code").notNull(),
  title: text("title").notNull(),
  segment: integer("segment"),
  propertyType: text("property_type").notNull(),
  floors: integer("floors"),
  widthM: doublePrecision("width_m"),
  priceBillion: doublePrecision("price_billion"),
  priceBefore: doublePrecision("price_before"),
  areaM2: doublePrecision("area_m2"),
  unitPrice: doublePrecision("unit_price"),
  province: text("province").notNull(),
  ward: text("ward").notNull(),
  street: text("street").notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  contactName: text("contact_name").notNull(),
  contactPhone: text("contact_phone").notNull(),
  monthlyRent: doublePrecision("monthly_rent"),
  legalStatus: text("legal_status").notNull(),
  roadWarning: boolean("road_warning").notNull(),
  description: text("description").notNull(),
  images: text("images").array().notNull(),
  warnings: text("warnings").array().notNull(),
  raw: jsonb("raw").notNull(),
  searchText: text("search_text").notNull(),
  contentHash: text("content_hash").notNull(),
  sourceIndex: integer("source_index").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  firstSeenAt: time("first_seen_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [
  index("listings_new_idx").on(t.isActive, t.firstSeenAt.desc(), t.sourceIndex),
  index("listings_area_idx").on(t.isActive, t.province, t.ward),
  index("listings_type_idx").on(t.isActive, t.propertyType),
  index("listings_price_idx").on(t.isActive, t.priceBillion),
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  active: boolean("active").notNull().default(true),
  tokenVersion: integer("token_version").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: time("locked_until"),
});

export const syncRuns = pgTable("sync_runs", {
  id: serial("id").primaryKey(),
  finishedAt: time("finished_at").notNull().defaultNow(),
  ok: boolean("ok").notNull(),
  total: integer("total").notNull().default(0),
  inserted: integer("inserted").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  deactivated: integer("deactivated").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  fileHash: text("file_hash").notNull().default(""),
  message: text("message").notNull().default(""),
});
