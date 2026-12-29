"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-navy p-4">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 shadow-xl">
        <h1 className="font-serif text-2xl font-bold text-navy">Đăng nhập nội bộ</h1>
        <label className="block text-sm font-medium">Tài khoản
          <input name="username" className="field mt-1" autoComplete="username" autoCapitalize="none" required />
        </label>
        <label className="block text-sm font-medium">Mật khẩu
          <input name="password" type="password" className="field mt-1" autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="text-sm text-hot">{error}</p>}
        <button disabled={pending} className="btn w-full bg-brand text-white disabled:opacity-60">
          {pending ? "Đang kiểm tra..." : "Đăng nhập"}
        </button>
      </form>
    </main>
  );
}
