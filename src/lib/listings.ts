import { and, asc, count, desc, eq, gt, gte, isNotNull, like, lt, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { listings, syncRuns } from "./schema";
import { provinceName, wardName } from "./geo";
import { normalize } from "./text";

export const PAGE_SIZE = 20;

export const PRICE_RANGES = [
  ["0-3", "Dưới 3 tỷ"], ["3-6", "3 - 6 tỷ"], ["6-10", "6 - 10 tỷ"],
  ["10-20", "10 - 20 tỷ"], ["20-50", "20 - 50 tỷ"], ["50-", "Trên 50 tỷ"],
] as const;
export const AREA_RANGES = [
  ["0-50", "Dưới 50 m²"], ["50-80", "50 - 80 m²"], ["80-150", "80 - 150 m²"],
  ["150-500", "150 - 500 m²"], ["500-", "Trên 500 m²"],
] as const;
export const SORTS = [
  ["new", "Mới nhất"], ["price_asc", "Giá tăng dần"], ["price_desc", "Giá giảm dần"],
  ["area_desc", "Diện tích lớn"], ["unit_asc", "Đơn giá/m² thấp"],
] as const;

export type Filters = {
  q: string; type: string; province: string; ward: string; price: string; area: string;
  legal: string; rent: string; road: string; sort: string; page: number;
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 100) : "");
  return {
    q: get("q"), type: get("type"), province: get("province"), ward: get("ward"),
    price: get("price"), area: get("area"), legal: get("legal"), rent: get("rent"), road: get("road"),
    sort: get("sort") || "new",
    page: Math.min(100_000, Math.max(1, Math.floor(Number(get("page"))) || 1)),
  };
}

function range(column: typeof listings.priceBillion | typeof listings.areaM2, value: string) {
  const m = /^(\d+)-(\d*)$/.exec(value);
  if (!m) return undefined;
  return and(gte(column, Number(m[1])), m[2] ? lt(column, Number(m[2])) : undefined);
}

function where(f: Filters): SQL | undefined {
  const words = normalize(f.q).split(" ").filter(Boolean).slice(0, 8);
  return and(
    eq(listings.isActive, true),
    ...words.map((w) => like(listings.searchText, `%${w.replace(/[\\%_]/g, "\\$&")}%`)),
    f.type ? eq(listings.propertyType, f.type) : undefined,
    f.province ? eq(listings.province, f.province) : undefined,
    f.ward ? eq(listings.ward, f.ward) : undefined,
    range(listings.priceBillion, f.price),
    range(listings.areaM2, f.area),
    f.legal ? eq(listings.legalStatus, f.legal) : undefined,
    f.rent ? isNotNull(listings.monthlyRent) : undefined,
    f.road === "ok" ? eq(listings.roadWarning, false) : undefined,
  );
}

const card = {
  id: listings.id, title: listings.title, priceBillion: listings.priceBillion, areaM2: listings.areaM2,
  propertyType: listings.propertyType, floors: listings.floors, widthM: listings.widthM,
  province: listings.province, ward: listings.ward, images: listings.images, firstSeenAt: listings.firstSeenAt,
};
export type Card = Pick<typeof listings.$inferSelect, keyof typeof card>;

const newest = [desc(listings.firstSeenAt), asc(listings.sourceIndex)];

export async function search(f: Filters) {
  const order =
    f.sort === "price_asc" ? [asc(listings.priceBillion)]
    : f.sort === "price_desc" ? [sql`${listings.priceBillion} DESC NULLS LAST`]
    : f.sort === "area_desc" ? [sql`${listings.areaM2} DESC NULLS LAST`]
    : f.sort === "unit_asc" ? [asc(listings.unitPrice)]
    : newest;
  const w = where(f);
  const [items, [{ total }]] = await Promise.all([
    db().select(card).from(listings).where(w).orderBy(...order, asc(listings.id))
      .limit(PAGE_SIZE).offset((f.page - 1) * PAGE_SIZE),
    db().select({ total: count() }).from(listings).where(w),
  ]);
  return { items, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export function featured() {
  return db().select(card).from(listings)
    .where(and(
      eq(listings.isActive, true), eq(listings.legalStatus, "pink_book_or_checked"),
      sql`cardinality(${listings.images}) > 0`, sql`cardinality(${listings.warnings}) = 0`,
    ))
    .orderBy(...newest).limit(5);
}

export async function byId(id: string) {
  const [row] = await db().select().from(listings).where(eq(listings.id, id));
  return row;
}

export function similar(x: typeof listings.$inferSelect) {
  return db().select(card).from(listings)
    .where(and(
      eq(listings.isActive, true), ne(listings.id, x.id), eq(listings.province, x.province), eq(listings.ward, x.ward),
      x.priceBillion ? gte(listings.priceBillion, x.priceBillion * 0.7) : undefined,
      x.priceBillion ? lte(listings.priceBillion, x.priceBillion * 1.3) : undefined,
    ))
    .orderBy(...newest).limit(4);
}

/** Danh sách lựa chọn cho bộ lọc, lấy từ dữ liệu thật */
export async function filterOptions(province: string) {
  const group = (column: typeof listings.propertyType | typeof listings.province | typeof listings.ward, extra?: SQL) =>
    db().select({ value: column, n: count() }).from(listings)
      .where(and(eq(listings.isActive, true), extra)).groupBy(column).orderBy(desc(count()));
  const [types, provinces, wards] = await Promise.all([
    group(listings.propertyType),
    group(listings.province),
    province ? group(listings.ward, eq(listings.province, province)) : Promise.resolve([]),
  ]);
  return {
    types: types.map((t) => [t.value, `${t.value} (${t.n})`] as const),
    provinces: provinces.map((p) => [p.value, `${provinceName(p.value)} (${p.n})`] as const),
    wards: wards.map((w) => [w.value, `${wardName(w.value)} (${w.n})`] as const)
      .sort((a, b) => a[1].localeCompare(b[1], "vi")),
  };
}

/** Phiên bản dữ liệu = lần đồng bộ gần nhất có thay đổi */
export async function dataVersion() {
  const [run] = await db().select().from(syncRuns)
    .where(and(eq(syncRuns.ok, true), or(gt(syncRuns.inserted, 0), gt(syncRuns.updated, 0), gt(syncRuns.deactivated, 0))))
    .orderBy(desc(syncRuns.id)).limit(1);
  return run;
}
