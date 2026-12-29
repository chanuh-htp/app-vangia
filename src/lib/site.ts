export const site = () => ({
  name: process.env.SITE_NAME || "Nguồn Nhà Nội Bộ",
  slogan: process.env.SITE_SLOGAN || "Kho nhà bán dành cho đội ngũ",
  hotline: (process.env.SITE_HOTLINE || "").replace(/[^\d+]/g, ""),
  email: process.env.SITE_EMAIL || "",
  address: process.env.SITE_ADDRESS || "",
});
