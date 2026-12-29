"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { COOKIE, MAX_AGE, sign } from "@/lib/session";

const DUMMY = bcrypt.hashSync("khong-ton-tai", 12); // để thời gian phản hồi như nhau

export async function login(_: string, form: FormData): Promise<string> {
  const username = String(form.get("username") ?? "").trim().toLowerCase().slice(0, 50);
  const password = String(form.get("password") ?? "").slice(0, 72);
  const [user] = await db().select().from(users).where(eq(users.username, username));

  if (user?.lockedUntil && user.lockedUntil > new Date()) return "Sai quá nhiều lần. Thử lại sau 15 phút.";
  const match = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
  if (!user || !user.active || !match) {
    if (user) {
      const [{ failedCount }] = await db().update(users)
        .set({ failedCount: sql`${users.failedCount} + 1` })
        .where(eq(users.id, user.id)).returning({ failedCount: users.failedCount });
      if (failedCount >= 5) {
        await db().update(users)
          .set({ failedCount: 0, lockedUntil: new Date(Date.now() + 15 * 60_000) })
          .where(eq(users.id, user.id));
      }
    }
    return "Sai tài khoản hoặc mật khẩu";
  }
  await db().update(users).set({ failedCount: 0, lockedUntil: null }).where(eq(users.id, user.id));
  (await cookies()).set(COOKIE, await sign({ uid: user.id, v: user.tokenVersion }), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE,
    // Đặt COOKIE_SECURE=false nếu chạy thử bằng http://
    secure: process.env.COOKIE_SECURE !== "false",
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
