import { closeDb } from "../src/lib/db";
import { syncFromFile } from "../src/lib/sync";

const result = await syncFromFile(process.argv.includes("--force"));
console.log(result);
await closeDb();
// 0: ổn, 1: lỗi, 2: file bị nghi ngờ (chưa ẩn tin cũ) để n8n còn báo
process.exit(!result.ok ? 1 : result.message.startsWith("CẢNH BÁO") ? 2 : 0);
