/** Bỏ dấu tiếng Việt để tìm "go vap" vẫn ra "Gò Vấp" */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/\s+/g, " ").trim();
}
