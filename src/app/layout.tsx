import type { Metadata, Viewport } from "next";
// Font cài qua npm: build không cần kết nối Google Fonts
import "@fontsource-variable/inter";
import "@fontsource-variable/lora";
import "./globals.css";

export const metadata: Metadata = {
  title: process.env.SITE_NAME || "Nguồn Nhà Nội Bộ",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d1b2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
