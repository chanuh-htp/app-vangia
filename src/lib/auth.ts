import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./schema";
import { COOKIE, verify } from "./session";

export async function currentUser() {
  const session = await verify((await cookies()).get(COOKIE)?.value);
  if (!session) return null;
  const [user] = await db().select().from(users).where(eq(users.id, session.uid));
  return user && user.active && user.tokenVersion === session.v ? user : null;
}

/** Gọi ở đầu mọi trang cần đăng nhập */
export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}
