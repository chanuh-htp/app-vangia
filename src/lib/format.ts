const nf = (d = 2) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: d });

export function price(billion: number | null): string {
  if (billion == null) return "Liên hệ";
  return billion < 1 ? `${nf(0).format(billion * 1000)} Triệu` : `${nf(2).format(billion)} Tỷ`;
}
export const money = (vnd: number | null) =>
  vnd == null ? "—" : vnd >= 1e9 ? `${nf().format(vnd / 1e9)} tỷ` : `${nf(1).format(vnd / 1e6)} triệu`;
export const area = (m2: number | null) => (m2 == null ? "—" : `${nf().format(m2)} m²`);
export const num = (n: number | null, unit = "") => (n == null ? "—" : nf().format(n) + unit);
export const dateTime = (d: Date) =>
  new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(d);
