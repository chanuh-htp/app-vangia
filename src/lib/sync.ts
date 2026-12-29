import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { desc, getTableColumns, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import { listings, syncRuns } from "./schema";
import { toRow } from "./parse";

type Row = NonNullable<ReturnType<typeof toRow>>;
export type SyncResult = {
  ok: boolean; total: number; inserted: number; updated: number; deactivated: number; skipped: number; message: string;
};

// Khi trùng id: ghi đè mọi cột, trừ id và ngày xuất hiện đầu tiên
const overwrite = Object.fromEntries(
  Object.entries(getTableColumns(listings))
    .filter(([key]) => key !== "id" && key !== "firstSeenAt")
    .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
);

export const dataFile = () => process.env.DATA_FILE || "./data/nguon_nha_all.json";

export async function syncFromFile(force = false) {
  return syncFromText(await readFile(/* turbopackIgnore: true */ dataFile(), "utf8"), force);
}

export async function syncFromText(text: string, force = false): Promise<SyncResult> {
  const fileHash = createHash("sha1").update(text).digest("hex");
  const empty = { total: 0, inserted: 0, updated: 0, deactivated: 0, skipped: 0 };

  const [last] = await db().select().from(syncRuns).orderBy(desc(syncRuns.id)).limit(1);
  if (!force && last?.ok && last.fileHash === fileHash) {
    return { ok: true, ...empty, total: last.total, message: "File không đổi, bỏ qua" };
  }

  try {
    const json: unknown = JSON.parse(text);
    if (!Array.isArray(json)) throw new Error("File JSON phải là một mảng [ ... ]");

    const byId = new Map<string, Row>();
    let skipped = 0;
    json.forEach((item, i) => {
      const row = toRow(item, i);
      if (row) byId.set(row.id, row);
      else skipped++;
    });
    if (byId.size === 0) throw new Error("Không có bản ghi hợp lệ, giữ nguyên dữ liệu cũ");

    return await db().transaction(async (tx) => {
      // Khoá để worker và API không đồng bộ chồng lên nhau
      await tx.execute(sql`SELECT pg_advisory_xact_lock(727001)`);

      const existing = await tx
        .select({ id: listings.id, contentHash: listings.contentHash, isActive: listings.isActive })
        .from(listings);
      const old = new Map(existing.map((e) => [e.id, e]));
      const inserts: Row[] = [];
      const updates: Row[] = [];
      for (const row of byId.values()) {
        const e = old.get(row.id);
        if (!e) inserts.push(row);
        else if (e.contentHash !== row.contentHash || !e.isActive) updates.push(row);
      }

      const activeBefore = existing.filter((e) => e.isActive).length;
      const gone = existing.filter((e) => e.isActive && !byId.has(e.id)).map((e) => e.id);
      // Chốt an toàn: crawl lỗi thường cho ra file cụt => không được ẩn hàng loạt
      const suspicious = !force && activeBefore > 0 && gone.length > activeBefore * 0.3;

      // Ghi theo lô (thêm mới và cập nhật chung 1 lệnh) để đồng bộ qua internet vẫn nhanh
      const now = new Date();
      const changed = [...inserts, ...updates].map((r) => ({ ...r, isActive: true, firstSeenAt: now, updatedAt: now }));
      for (let i = 0; i < changed.length; i += 200) {
        await tx.insert(listings).values(changed.slice(i, i + 200))
          .onConflictDoUpdate({ target: listings.id, set: overwrite });
      }
      if (!suspicious) {
        for (let i = 0; i < gone.length; i += 1000) {
          await tx.update(listings).set({ isActive: false, updatedAt: now })
            .where(inArray(listings.id, gone.slice(i, i + 1000)));
        }
      }

      const result: SyncResult = {
        ok: true, total: byId.size, inserted: inserts.length, updated: updates.length,
        deactivated: suspicious ? 0 : gone.length, skipped,
        message: suspicious
          ? `CẢNH BÁO: ${gone.length} tin biến mất (>30%), chưa ẩn. Kiểm tra file rồi chạy: npm run sync -- --force`
          : "Đồng bộ thành công",
      };
      // File bị nghi ngờ không lưu hash, để --force hoặc lần sau vẫn xử lý lại
      await tx.insert(syncRuns).values({ ...result, fileHash: suspicious ? "" : fileHash });
      return result;
    });
  } catch (e) {
    const message = e instanceof Error ? e.message.slice(0, 500) : String(e);
    await db().insert(syncRuns).values({ ok: false, fileHash, message });
    return { ok: false, ...empty, message };
  }
}
