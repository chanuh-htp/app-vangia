import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import Gallery from "@/components/Gallery";
import ListingCard from "@/components/ListingCard";
import { requireUser } from "@/lib/auth";
import { byId, similar } from "@/lib/listings";
import { area, dateTime, money, num, price } from "@/lib/format";
import { provinceName, wardName } from "@/lib/geo";

const LEGAL: Record<string, string> = { pink_book_or_checked: "Có sổ hồng / đã kiểm tra", unknown: "Chưa rõ" };
const WARNING: Record<string, string> = { unit_price_outlier: "Đơn giá/m² bất thường — kiểm tra lại giá và diện tích" };

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const x = await byId(decodeURIComponent(id));
  if (!x) notFound();
  const related = await similar(x);
  const attributes = (x.raw as { attributes?: unknown[] }).attributes ?? [];
  const phone = x.contactPhone.replace(/[^\d+]/g, "");

  const rows: [string, string][] = [
    ["Mã tin", x.id],
    ["Mã hợp đồng", x.contractCode || "—"],
    ["Phân khúc (mã nguồn)", num(x.segment)],
    ["Loại (suy từ tiêu đề)", x.propertyType],
    ["Giá", price(x.priceBillion)],
    ["Giá trước đó", x.priceBefore == null ? "—" : price(x.priceBefore)],
    ["Diện tích", area(x.areaM2)],
    ["Đơn giá", x.unitPrice == null ? "—" : `${money(x.unitPrice)}/m²`],
    ["Chiều ngang", num(x.widthM, " m")],
    ["Số tầng", num(x.floors)],
    ["Địa chỉ", x.address || "—"],
    ["Đường", x.street || "—"],
    ["Phường/Xã", wardName(x.ward) || "—"],
    ["Tỉnh/TP", provinceName(x.province) || "—"],
    ["Tọa độ", x.lat != null && x.lng != null ? `${x.lat}, ${x.lng}` : "—"],
    ["Pháp lý", LEGAL[x.legalStatus] ?? x.legalStatus],
    ["Thu nhập cho thuê", x.monthlyRent == null ? "—" : `${money(x.monthlyRent)}/tháng`],
    ["Cảnh báo đường", x.roadWarning ? "Có — cần kiểm tra thực tế" : "Không"],
    ["Đặc điểm", attributes.length ? attributes.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(", ") : "—"],
    ["Người liên hệ", x.contactName || "—"],
    ["Số điện thoại", x.contactPhone || "—"],
    ["Xuất hiện lần đầu", dateTime(x.firstSeenAt)],
    ["Cập nhật", dateTime(x.updatedAt)],
  ];
  const mapQuery = x.lat != null && x.lng != null
    ? `${x.lat},${x.lng}`
    : [x.address || x.street, wardName(x.ward), provinceName(x.province)].filter(Boolean).join(", ");

  return (
    <Shell user={user.username}>
      <Link href="/" className="text-sm text-slate-500 hover:text-brand">‹ Về danh sách</Link>
      <article className="panel mt-3 space-y-5 p-4 md:p-6">
        {!x.isActive && <p className="bg-amber-100 p-3 text-sm">Tin này không còn trong file nguồn (có thể đã bán hoặc gỡ).</p>}
        {x.warnings.map((w) => <p key={w} className="bg-amber-100 p-3 text-sm">⚠ {WARNING[w] ?? w}</p>)}
        <h1 className="font-serif text-xl font-bold md:text-3xl">{x.title}</h1>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-4">
          <span className="text-3xl font-extrabold text-hot">{price(x.priceBillion)}</span>
          <span className="font-semibold text-slate-600">Diện tích: {area(x.areaM2)}</span>
        </div>
        <Gallery images={x.images} title={x.title} />
        <div className="flex flex-wrap gap-3">
          {phone && <a href={`tel:${phone}`} className="btn bg-blue-600 text-white">📞 {x.contactPhone}</a>}
          {phone && <a href={`https://zalo.me/${phone}`} target="_blank" rel="noreferrer" className="btn bg-green-700 text-white">Zalo nguồn</a>}
          {mapQuery && (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
              target="_blank" rel="noreferrer" className="btn bg-navy2 text-white">Xem bản đồ</a>
          )}
        </div>
        <section>
          <h2 className="mb-2 font-bold uppercase">Thông tin chi tiết</h2>
          <dl className="grid border-t text-sm md:grid-cols-2 md:gap-x-8">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b py-2">
                <dt className="shrink-0 text-slate-500">{k}</dt>
                <dd className="min-w-0 text-right font-medium break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="mb-2 font-bold uppercase">Mô tả</h2>
          <p className="leading-7 break-words whitespace-pre-line">{x.description || "Không có mô tả."}</p>
        </section>
        <details>
          <summary className="cursor-pointer text-sm text-slate-500">Xem dữ liệu gốc (JSON)</summary>
          <pre className="mt-2 max-h-96 overflow-auto bg-slate-900 p-3 text-xs text-slate-100">{JSON.stringify(x.raw, null, 2)}</pre>
        </details>
      </article>
      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 border-b-2 border-brand pb-2 font-serif text-xl font-bold uppercase">Tin tương tự</h2>
          <div className="grid gap-5 md:grid-cols-2">{related.map((s) => <ListingCard key={s.id} item={s} />)}</div>
        </section>
      )}
    </Shell>
  );
}
