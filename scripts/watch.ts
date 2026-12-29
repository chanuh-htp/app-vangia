/** Kiểm tra file JSON mỗi N giây; file đổi và đã ghi xong thì đồng bộ. */
import { stat } from "node:fs/promises";
import { dataFile, syncFromFile } from "../src/lib/sync";

const seconds = Number(process.env.WATCH_SECONDS) || 30;
let previous = "";
let done = "";
console.log(`Theo dõi ${dataFile()} mỗi ${seconds}s`);

async function tick() {
  try {
    const s = await stat(dataFile());
    const signature = `${s.mtimeMs}:${s.size}`;
    // Chỉ đọc khi 2 lần kiểm tra liên tiếp giống nhau (crawler đã ghi xong)
    if (signature === previous && signature !== done) {
      const r = await syncFromFile();
      console.log(new Date().toISOString(), r);
      if (r.ok) done = signature;
    }
    previous = signature;
  } catch (e) {
    console.error(new Date().toISOString(), e instanceof Error ? e.message : e);
  }
  setTimeout(tick, seconds * 1000);
}
void tick();
