import Shell from "@/components/Shell";
import { requireUser } from "@/lib/auth";
import { site } from "@/lib/site";

export default async function Contact() {
  const user = await requireUser();
  const s = site();
  return (
    <Shell user={user.username}>
      <div className="panel mx-auto max-w-xl space-y-3 p-6">
        <h1 className="font-serif text-2xl font-bold">Liên hệ</h1>
        <p>Hotline: {s.hotline ? <a className="text-brand underline" href={`tel:${s.hotline}`}>{s.hotline}</a> : "chưa cấu hình"}</p>
        <p>Email: {s.email || "chưa cấu hình"}</p>
        <p>Địa chỉ: {s.address || "chưa cấu hình"}</p>
      </div>
    </Shell>
  );
}
