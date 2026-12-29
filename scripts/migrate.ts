// Neon: tạo bảng nên dùng kết nối trực tiếp (không qua pooler)
if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, db } from "../src/lib/db";

await migrate(db(), { migrationsFolder: "./drizzle" });
console.log("Database đã sẵn sàng");
await closeDb();
