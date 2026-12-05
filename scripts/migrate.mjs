// สร้าง/อัปเดตตารางในฐานข้อมูล (รันซ้ำได้)
// ใช้: npm run db:migrate
import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");

// รอ DB พร้อม (สำคัญตอนรันใน docker compose)
let client;
for (let attempt = 1; ; attempt++) {
  client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    break;
  } catch (e) {
    await client.end().catch(() => {});
    if (attempt >= 30) throw e;
    console.log(`รอฐานข้อมูล... (${attempt})`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

try {
  await client.query(sql);
  console.log("✓ migrate เรียบร้อย");
} finally {
  await client.end();
}
