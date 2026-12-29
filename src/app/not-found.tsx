import Link from "next/link";

export default function NotFound() {
  return (
    <main className="p-10 text-center">
      <p className="mb-3">Không tìm thấy trang.</p>
      <Link href="/" className="text-brand underline">Về trang chủ</Link>
    </main>
  );
}
