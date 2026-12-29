import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const g = globalThis as unknown as { db?: NodePgDatabase & { $client: Pool } };

export function db() {
  if (!g.db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Thiếu biến môi trường DATABASE_URL");
    const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5000 });
    attachDatabasePool(pool); // đóng kết nối rảnh trước khi Vercel tạm ngưng function
    g.db = drizzle(pool);
  }
  return g.db;
}

export const closeDb = () => db().$client.end();
