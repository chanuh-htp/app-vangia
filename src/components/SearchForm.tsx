"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Filters } from "@/lib/listings";

type Option = readonly (readonly [string, string])[];
type Props = {
  filters: Filters;
  types: Option; provinces: Option; wards: Option; prices: Option; areas: Option; sorts: Option;
};

export default function SearchForm({ filters: f, types, provinces, wards, prices, areas, sorts }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false); // chỉ dùng trên mobile

  function go(form: HTMLFormElement, clearWard = false) {
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (v && !(clearWard && k === "ward")) params.set(k, String(v));
    router.push(`/?${params}`);
  }
  const select = (name: keyof Filters, label: string, options: Option) => (
    <select name={name} defaultValue={String(f[name])} aria-label={label} className="field"
      onChange={name === "province" ? (e) => go(e.currentTarget.form!, true) : undefined}>
      <option value="">{label}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    // key để form nạp lại giá trị mặc định khi URL đổi
    <form key={JSON.stringify(f)} action="/" className="panel space-y-3 p-4"
      onSubmit={(e) => { e.preventDefault(); setOpen(false); go(e.currentTarget); }}>
      <h2 className="border-b pb-2 font-extrabold uppercase">Tìm kiếm bất động sản</h2>
      <input name="q" defaultValue={f.q} enterKeyHint="search" className="field" placeholder="Từ khóa, đường, SĐT, mã HĐ..." />
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn w-full border border-slate-300 lg:hidden">
        {open ? "Ẩn bộ lọc ▲" : "Bộ lọc ▼"}
      </button>
      <div className={`space-y-3 ${open ? "" : "max-lg:hidden"}`}>
      {select("type", "Loại BĐS (Tất cả)", types)}
      {select("province", "Tỉnh/TP (Tất cả)", provinces)}
      {wards.length > 0 && select("ward", "Phường/Xã (Tất cả)", wards)}
      {select("price", "Mức giá (Tất cả)", prices)}
      {select("area", "Diện tích (Tất cả)", areas)}
      {select("legal", "Pháp lý (Tất cả)", [["pink_book_or_checked", "Có sổ / đã kiểm tra"], ["unknown", "Chưa rõ"]])}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="rent" value="1" defaultChecked={!!f.rent} /> Có thu nhập cho thuê
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="road" value="ok" defaultChecked={f.road === "ok"} /> Ẩn tin có cảnh báo đường
      </label>
      <select name="sort" defaultValue={f.sort} aria-label="Sắp xếp" className="field">
        {sorts.map(([v, l]) => <option key={v} value={v}>Sắp xếp: {l}</option>)}
      </select>
      </div>
      <button className="btn w-full bg-brand text-white">Tìm kiếm</button>
      <Link href="/" className="block text-center text-sm text-slate-500 underline">Xóa bộ lọc</Link>
    </form>
  );
}
