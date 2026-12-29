"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Photo from "./Photo";

type Slide = { id: string; title: string; image?: string; price: string; place: string; info: string };

export default function Carousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const n = slides.length;
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => x + 1), 6000);
    return () => clearInterval(t);
  }, [n]);
  if (!n) return null;
  const s = slides[((i % n) + n) % n];
  const arrow = "absolute top-1/3 h-10 w-10 rounded-full bg-black/50 text-xl text-white";
  return (
    <section className="panel relative h-96 overflow-hidden md:h-[30rem]">
      <Photo src={s.image} alt={s.title} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-3 bottom-8 bg-black/70 p-4 text-white md:right-24">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-brand px-2 py-1 font-bold">{s.price}</span>
          <span className="text-slate-300">📍 {s.place}</span>
        </div>
        <h2 className="line-clamp-2 font-serif text-lg font-bold text-gold uppercase md:text-2xl">{s.title}</h2>
        <p className="my-2 text-sm">{s.info}</p>
        <Link href={`/tin/${encodeURIComponent(s.id)}`} className="btn bg-brand py-1.5">Xem chi tiết →</Link>
      </div>
      <button aria-label="Tin trước" onClick={() => setI(i - 1)} className={`${arrow} left-2`}>‹</button>
      <button aria-label="Tin sau" onClick={() => setI(i + 1)} className={`${arrow} right-2`}>›</button>
    </section>
  );
}
