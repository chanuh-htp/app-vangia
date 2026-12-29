"use client";

import { useEffect, useRef, useState } from "react";
import Photo from "./Photo";

export default function Gallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef(0);
  const n = images.length;
  const move = (d: number) => setI((x) => (x + d + n) % n);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setI((x) => (x - 1 + n) % n);
      if (e.key === "ArrowRight") setI((x) => (x + 1) % n);
    };
    if (n > 1) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n]);

  if (!n) return <Photo alt={title} className="aspect-video w-full" />;
  const index = i % n;
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      const d = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(d) > 40) move(d > 0 ? -1 : 1);
    },
  };
  const arrows = (
    <>
      <button aria-label="Ảnh trước" onClick={() => move(-1)} className="absolute top-1/2 left-2 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-xl text-white">‹</button>
      <button aria-label="Ảnh sau" onClick={() => move(1)} className="absolute top-1/2 right-2 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-xl text-white">›</button>
    </>
  );
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black md:aspect-video" {...swipe}>
        <Photo src={images[index]} alt={`${title} - ảnh ${index + 1}`} className="h-full w-full !object-contain" />
        {arrows}
        <button onClick={() => dialog.current?.showModal()} className="absolute top-2 right-2 rounded bg-black/60 px-3 py-1 text-sm text-white">⤢ Phóng to</button>
        <span className="absolute right-2 bottom-2 rounded bg-black/60 px-2 text-sm text-white">{index + 1} / {n}</span>
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {images.map((src, k) => (
          <button key={k} aria-label={`Ảnh ${k + 1}`} onClick={() => setI(k)}
            className={`h-16 w-24 shrink-0 overflow-hidden rounded border-2 ${k === index ? "border-blue-500" : "border-transparent opacity-60"}`}>
            <Photo src={src} alt="" className="h-full w-full" />
          </button>
        ))}
      </div>
      <dialog ref={dialog} className="m-auto h-dvh max-h-none w-screen max-w-none bg-black/95 backdrop:bg-black">
        <div className="relative h-full" {...swipe}>
          <Photo src={images[index]} alt={title} className="h-full w-full !object-contain" />
          {arrows}
          <button onClick={() => dialog.current?.close()} className="absolute top-3 right-3 rounded bg-white px-3 py-1 text-sm font-bold">Đóng ✕</button>
        </div>
      </dialog>
    </div>
  );
}
