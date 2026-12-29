import Link from "next/link";
import { logout } from "@/app/login/actions";
import { site } from "@/lib/site";
import { dataVersion } from "@/lib/listings";
import { dateTime } from "@/lib/format";
import AutoRefresh from "./AutoRefresh";

const MENU = [
  ["/", "Trang chủ"],
  ["/?type=Nh%C3%A0+t%E1%BA%A7ng", "Nhà tầng"],
  ["/?type=Nh%C3%A0+c%E1%BA%A5p+4", "Nhà cấp 4"],
  ["/?type=%C4%90%E1%BA%A5t", "Đất"],
  ["/?rent=1", "Có dòng tiền"],
  ["/lien-he", "Liên hệ"],
] as const;

export default async function Shell({ user, children }: { user: string; children: React.ReactNode }) {
  const s = site();
  const version = await dataVersion();
  const links = MENU.map(([href, label]) => (
    <Link key={href} href={href} className="block px-3 py-3 text-sm font-semibold hover:text-gold">{label}</Link>
  ));
  const out = (
    <form action={logout}>
      <button className="block px-3 py-3 text-sm text-slate-300 hover:text-gold">Đăng xuất ({user})</button>
    </form>
  );
  return (
    <>
      <div className="hidden bg-[#060f1d] text-xs text-slate-400 md:block">
        <div className="mx-auto flex max-w-7xl gap-6 px-4 py-2">
          {s.email && <span>✉ {s.email}</span>}
          {s.hotline && <span>☎ Hotline: <b className="text-gold">{s.hotline}</b></span>}
          {s.address && <span>📍 {s.address}</span>}
        </div>
      </div>
      <header className="relative bg-navy text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4">
          <Link href="/" className="min-w-0">
            <div className="truncate text-lg font-extrabold uppercase md:text-2xl">{s.name}</div>
            <div className="truncate text-xs text-gold md:text-sm">{s.slogan}</div>
          </Link>
          <nav className="hidden items-center lg:flex">{links}{out}</nav>
          <details className="lg:hidden">
            <summary aria-label="Mở menu" className="cursor-pointer list-none p-2 text-2xl">☰</summary>
            <nav className="absolute inset-x-0 top-full z-30 border-t border-white/10 bg-navy px-2 pb-2">{links}{out}</nav>
          </details>
        </div>
      </header>
      <div className="bg-navy2 px-4 py-3 text-center text-xs font-bold tracking-wide text-gold md:text-sm">
        {version ? `DỮ LIỆU CẬP NHẬT LÚC ${dateTime(version.finishedAt)}` : "CHƯA CÓ DỮ LIỆU — HÃY CHẠY ĐỒNG BỘ"}
      </div>
      <main className="mx-auto max-w-7xl px-4 py-6 pb-28 md:pb-10">{children}</main>
      <AutoRefresh version={version?.id ?? 0} />
      {s.hotline && <ContactBar phone={s.hotline} />}
    </>
  );
}

export function ContactBar({ phone }: { phone: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-3 border-t bg-white p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] md:hidden">
      <a href={`tel:${phone}`} className="btn bg-blue-600 text-white">📞 Gọi ngay</a>
      <a href={`https://zalo.me/${phone}`} target="_blank" rel="noreferrer" className="btn bg-green-700 text-white">💬 Chat Zalo</a>
    </div>
  );
}
