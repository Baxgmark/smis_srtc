// ข้อมูลตัวอย่างสำหรับทดสอบ (ชื่อสมมติทั้งหมด)
// ใช้: npm run db:seed
// บัญชีครูทดสอบ: username = teacher1, password = SEED_TEACHER_PASSWORD หรือ "teacher1234"
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const PASSWORD = process.env.SEED_TEACHER_PASSWORD || "teacher1234";

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function linkCode() {
  return Array.from(randomBytes(6), (x) => ALPHABET[x % ALPHABET.length]).join("");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  const t = await client.query(
    `INSERT INTO teachers (username, password_hash, full_name)
     VALUES ('teacher1', $1, 'ครูสมศรี ตัวอย่าง')
     ON CONFLICT (username) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    [hashPassword(PASSWORD)],
  );
  const teacherId = t.rows[0].id;

  const c = await client.query(
    `INSERT INTO classrooms (name, department, advisor_id)
     VALUES ('ปวช.1/1', 'เทคโนโลยีสารสนเทศ', $1)
     ON CONFLICT (name) DO UPDATE SET advisor_id = EXCLUDED.advisor_id
     RETURNING id`,
    [teacherId],
  );
  const classroomId = c.rows[0].id;

  const students = [
    ["69001", "นาย", "ก้องภพ", "ทดสอบ"],
    ["69002", "นาย", "ธนากร", "ตัวอย่าง"],
    ["69003", "นางสาว", "พิมพ์ชนก", "สมมติ"],
    ["69004", "นางสาว", "ณัฐธิดา", "ทดลอง"],
    ["69005", "นาย", "ภูมิพัฒน์", "จำลอง"],
    ["69006", "นางสาว", "กมลชนก", "ตัวอย่าง"],
  ];
  for (const [code, prefix, first, last] of students) {
    await client.query(
      `INSERT INTO students (student_code, prefix, first_name, last_name, classroom_id, link_code)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (student_code) DO NOTHING`,
      [code, prefix, first, last, classroomId, linkCode()],
    );
  }
  await client.query("COMMIT");
  console.log("✓ seed เรียบร้อย: ครู teacher1, ห้อง ปวช.1/1, นักเรียน 6 คน");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
