import Link from "next/link";
import Shell from "@/components/Shell";
import SearchForm from "@/components/SearchForm";
import ListingCard from "@/components/ListingCard";
import Carousel from "@/components/Carousel";
import { requireUser } from "@/lib/auth";
import { AREA_RANGES, featured, filterOptions, parseFilters, PRICE_RANGES, search, SORTS } from "@/lib/listings";
import { area, price } from "@/lib/format";
import { provinceName, wardName } from "@/lib/geo";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const f = parseFilters(sp);
  const filtered = Object.keys(sp).length > 0;
  const [result, options, top] = await Promise.all([
    search(f), filterOptions(f.province), filtered ? Promise.resolve([]) : featured(),
  ]);

  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v && k !== "page" && !(k === "sort" && v === "new")) q.set(k, String(v));
    q.set("page", String(p));
    return `/?${q}`;
  };
  const around = [...new Set([1, f.page - 2, f.page - 1, f.page, f.page + 1, f.page + 2, result.pages])]
    .filter((p) => p >= 1 && p <= result.pages).sort((a, b) => a - b);
  const form = <SearchForm filters={f} {...options} prices={PRICE_RANGES} areas={AREA_RANGES} sorts={SORTS} />;

  return (
    <Shell user={user.username}>
      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside>{form}</aside>
        <div className="space-y-6">
          {top.length > 0 && f.page === 1 && (
            <Carousel slides={top.map((x) => ({
              id: x.id, title: x.title, image: x.images[0], price: price(x.priceBillion),
              place: [wardName(x.ward), provinceName(x.province)].filter(Boolean).join(", "),
              info: `${area(x.areaM2)} · ${x.propertyType}`,
            }))} />
          )}
          <h1 className="border-b-2 border-brand pb-3 font-serif text-2xl font-bold uppercase">
            {filtered ? "Kết quả" : "Danh sách bất động sản"}
            <span className="ml-2 font-sans text-sm font-normal text-slate-500">{result.total.toLocaleString("vi-VN")} tin</span>
          </h1>
          {result.items.length === 0 ? (
            <p className="panel p-8 text-center text-slate-500">
              Không có tin phù hợp. <Link href="/" className="text-brand underline">Xóa bộ lọc</Link>
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {result.items.map((x) => <ListingCard key={x.id} item={x} />)}
            </div>
          )}
          {result.pages > 1 && (
            <nav aria-label="Phân trang" className="flex flex-wrap items-center gap-2 border-t pt-4">
              {f.page > 1 && <Link href={pageHref(f.page - 1)} className="px-3 py-2">‹ Trước</Link>}
              {around.map((p) => (
                <Link key={p} href={pageHref(p)} aria-current={p === f.page ? "page" : undefined}
                  className={`min-w-10 px-3 py-2 text-center font-bold ${p === f.page ? "bg-brand text-white" : "bg-slate-100"}`}>{p}</Link>
              ))}
              {f.page < result.pages && <Link href={pageHref(f.page + 1)} className="ml-auto px-3 py-2">Sau ›</Link>}
            </nav>
          )}
        </div>
      </div>
    </Shell>
  );
}
