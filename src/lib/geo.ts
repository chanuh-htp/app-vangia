import geo from "../data/geo.json";

const provinces = geo.provinces as Record<string, string>;
const wards = geo.wards as Record<string, string>;

export const provinceName = (code: string) => provinces[code] ?? (code ? `Mã tỉnh ${code}` : "");
export const wardName = (code: string) => wards[code] ?? (code ? `Mã phường ${code}` : "");
