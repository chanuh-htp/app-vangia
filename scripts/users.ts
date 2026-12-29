/**
 * npm run users -- init              tạo 10 tài khoản user01..user10 (bỏ qua nếu đã có)
 * npm run users -- list
 * npm run users -- reset user03      cấp mật khẩu mới, đăng xuất mọi thiết bị
 * npm run users -- disable user03    khoá tài khoản
 * npm run users -- enable user03
 * npm run users -- add ten_moi
 */
import { randomInt } from "node:crypto";
import { dirname } from "node:path";
import { appendFile, mkdir } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { asc, eq, sql } from "drizzle-orm";
import { closeDb, db } from "../src/lib/db";
import { users } from "../src/lib/schema";

const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const password = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const out = process.env.ACCOUNTS_FILE || "./secrets/accounts.txt";

async function record(username: string, pw: string) {
  console.log(`${username}  ${pw}`); // in ra trước để không bao giờ mất mật khẩu
  try {
    await mkdir(dirname(out), { recursive: true });
    await appendFile(out, `${username}\t${pw}\n`, { mode: 0o600 });
  } catch {
    console.warn(`Không ghi được ${out}, hãy chép mật khẩu ở trên`);
  }
}

async function create(username: string) {
  const [found] = await db().select({ id: users.id }).from(users).where(eq(users.username, username));
  if (found) return;
  const pw = password();
  await db().insert(users).values({ username, passwordHash: await bcrypt.hash(pw, 12) });
  await record(username, pw);
}

/** Cập nhật 1 tài khoản và đăng xuất mọi phiên đang mở */
async function change(username: string, values: Partial<typeof users.$inferInsert>) {
  const done = await db().update(users)
    .set({ ...values, tokenVersion: sql`${users.tokenVersion} + 1` })
    .where(eq(users.username, username)).returning({ id: users.id });
  if (!done.length) throw new Error(`Không có tài khoản ${username}`);
}

const [command, name] = process.argv.slice(2);
if (command === "init") {
  for (let i = 1; i <= 10; i++) await create(`user${String(i).padStart(2, "0")}`);
  console.log(`Hãy lưu lại mật khẩu (bản sao tại ${out}), hệ thống chỉ giữ bản mã hoá`);
} else if (command === "list") {
  console.table(await db().select({ username: users.username, active: users.active }).from(users).orderBy(asc(users.id)));
} else if (command === "add" && name) {
  await create(name.toLowerCase());
} else if (command === "reset" && name) {
  const pw = password();
  await change(name, { passwordHash: await bcrypt.hash(pw, 12), failedCount: 0, lockedUntil: null });
  await record(name, pw);
} else if ((command === "disable" || command === "enable") && name) {
  await change(name, { active: command === "enable" });
  console.log("Xong");
} else {
  console.log("Lệnh: init | list | add <tên> | reset <tên> | disable <tên> | enable <tên>");
}
await closeDb();
