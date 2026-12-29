import { createHash } from "node:crypto";
import { normalize } from "./text";
import { provinceName, wardName } from "./geo";

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown) => (typeof v === "string" ? v.replace(/\u0000/g, "") : typeof v === "number" ? String(v) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const int = (v: unknown) => (Number.isInteger(v) && Math.abs(v as number) < 2e9 ? (v as number) : null);
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

// Tiêu đề nguồn có dạng: "<địa chỉ> <diện tích> <số tầng|Đất|C4> <ngang> <dài> <giá> tỷ ..."
const N = String.raw`\d+(?:[.,]\d+)?`;
const TITLE = new RegExp(
  String.raw`\s${N}(?:/${N})?\s+(Đất|đất|C4|c4|CHDV|\d{1,2})\s+(${N})(?:/${N})?\s+${N}\s+${N}\s*[Tt]ỷ`,
);

export function fromTitle(title: string) {
  const m = TITLE.exec(title);
  if (!m) return { propertyType: /(^|\s)đất(\s|$)/i.test(title) ? "Đất" : "Khác", floors: null, widthM: null };
  const kind = m[1].toLowerCase();
  const widthM = Number(m[2].replace(",", "."));
  if (kind === "đất") return { propertyType: "Đất", floors: null, widthM };
  if (kind === "c4") return { propertyType: "Nhà cấp 4", floors: 1, widthM };
  if (kind === "chdv") return { propertyType: "CHDV", floors: null, widthM };
  return { propertyType: "Nhà tầng", floors: Number(kind), widthM };
}

/** Đổi 1 bản ghi trong file JSON thành 1 dòng database. Trả null nếu thiếu id hoặc tiêu đề. */
export function toRow(input: unknown, sourceIndex: number) {
  const r = obj(input);
  const id = str(r.id).trim();
  const title = str(r.title).trim();
  if (!id || !title) return null;
  const loc = obj(r.location), contact = obj(r.contact), ins = obj(r.insights);
  const t = fromTitle(title);
  const province = str(loc.province), ward = str(loc.ward);
  const description = str(r.description);
  return {
    id, title, description,
    contractCode: str(r.contract_code),
    segment: int(r.segment),
    propertyType: t.propertyType,
    floors: int(r.floor) ?? t.floors,
    widthM: num(r.front_m) ?? t.widthM,
    priceBillion: num(r.price_billion),
    priceBefore: num(r.price_before_billion),
    areaM2: num(r.area_m2),
    unitPrice: num(r.unit_price_vnd_m2),
    province, ward,
    street: str(loc.street), address: str(loc.address),
    lat: num(loc.lat), lng: num(loc.lng),
    contactName: str(contact.name), contactPhone: str(contact.phone),
    monthlyRent: num(ins.monthly_rent_vnd),
    legalStatus: str(ins.legal_status) || "unknown",
    roadWarning: ins.has_road_warning === true,
    images: list(r.images).filter((u) => /^https?:\/\//.test(u)),
    warnings: list(r.warnings),
    raw: r as object,
    searchText: normalize([title, str(r.contract_code), str(loc.address), str(loc.street),
      wardName(ward), provinceName(province), str(contact.phone), str(contact.name), description].join(" ")),
    // v1: tăng số này khi đổi cách chuyển đổi để mọi tin được ghi lại
    contentHash: createHash("sha1").update("v1" + JSON.stringify(r)).digest("hex"),
    sourceIndex,
  };
}
