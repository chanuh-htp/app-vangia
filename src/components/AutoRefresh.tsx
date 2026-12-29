"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Hỏi server mỗi 60s; có dữ liệu mới thì tải lại nội dung mà không reload cả trang */
export default function AutoRefresh({ version }: { version: number }) {
  const router = useRouter();
  const current = useRef(version);
  useEffect(() => { current.current = version; }, [version]);
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        if (res.status === 401) return window.location.assign("/login");
        const data = await res.json();
        if (data.version !== current.current) router.refresh();
      } catch { /* mất mạng: thử lại ở lần sau */ }
    }, 60_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
