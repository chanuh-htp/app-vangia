"use client";

import { useState } from "react";

/** Ảnh lấy thẳng từ CDN nguồn; hỏng link thì hiện ô thay thế */
export default function Photo({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState("");
  if (!src || broken === src) {
    return <div className={`flex items-center justify-center bg-slate-200 text-xs text-slate-500 ${className}`}>Không có ảnh</div>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" className={`object-cover ${className}`}
      onError={() => setBroken(src)}
      ref={(el) => { if (el?.complete && el.naturalWidth === 0) setBroken(src); }} />
  );
}
