import Link from "next/link";
import type { Card } from "@/lib/listings";
import { area, price } from "@/lib/format";
import { provinceName, wardName } from "@/lib/geo";
import Photo from "./Photo";

export default function ListingCard({ item }: { item: Card }) {
  const isNew = Date.now() - item.firstSeenAt.getTime() < 24 * 3600_000;
  const href = `/tin/${encodeURIComponent(item.id)}`;
  const specs = [
    ["⤢", area(item.areaM2)],
    ["⌂", item.floors && item.propertyType === "Nhà tầng" ? `Nhà ${item.floors} tầng` : item.propertyType],
    ["↔", item.widthM ? `Ngang ${item.widthM} m` : "Ngang: —"],
    ["📍", wardName(item.ward) || provinceName(item.province) || "—"],
  ];
  return (
    <article className="panel flex flex-col p-4">
      <h3 className="mb-3 line-clamp-2 min-h-12 font-bold">
        <Link href={href} className="hover:text-brand">{item.title}</Link>
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <Link href={href} className="relative block aspect-[4/3]">
          <Photo src={item.images[0]} alt={item.title} className="absolute inset-0 h-full w-full" />
          {isNew && <span className="absolute top-2 left-2 rounded bg-hot px-2 py-0.5 text-[10px] font-bold text-white">MỚI</span>}
        </Link>
        <ul className="flex flex-col justify-around border bg-slate-50 p-2 text-xs text-slate-600 sm:text-sm">
          {specs.map(([icon, text]) => (
            <li key={icon} className="flex gap-2"><span aria-hidden>{icon}</span><span className="truncate">{text}</span></li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="text-lg font-extrabold text-hot">{price(item.priceBillion)}</span>
        <Link href={href} className="btn bg-navy2 py-1.5 text-xs text-white">Chi tiết ›</Link>
      </div>
    </article>
  );
}
