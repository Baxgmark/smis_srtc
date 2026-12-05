import { query, queryOne } from "@/lib/db";
import { getProfileName, replyMessage, verifySignature } from "@/lib/line";

// ตั้ง Webhook URL ใน LINE Developers Console เป็น https://<โดเมน>/api/line/webhook

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { type: string; userId?: string };
  message?: { type: string; text?: string };
};

const WELCOME =
  "สวัสดีครับ 🙏 ระบบแจ้งผลเช็คชื่อนักเรียน\n" +
  "กรุณาพิมพ์ \"รหัสผูกบัญชี 6 ตัว\" ที่ได้รับจากครูที่ปรึกษา เพื่อรับแจ้งเตือนการมาเรียนของบุตรหลาน\n\n" +
  "พิมพ์ \"สถานะ\" เพื่อดูรายชื่อนักเรียนที่ผูกไว้";

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-line-signature"))) {
    return new Response("invalid signature", { status: 401 });
  }

  const body = JSON.parse(raw) as { events?: LineEvent[] };
  for (const event of body.events ?? []) {
    try {
      await handleEvent(event);
    } catch (e) {
      console.error("LINE webhook event error", e);
    }
  }
  return Response.json({ ok: true });
}

async function handleEvent(event: LineEvent) {
  const userId = event.source?.userId;
  const replyToken = event.replyToken;
  if (!userId || !replyToken || event.source?.type !== "user") return;

  if (event.type === "follow") {
    await replyMessage(replyToken, [{ type: "text", text: WELCOME }]);
    return;
  }

  if (event.type !== "message" || event.message?.type !== "text") return;
  const text = (event.message.text ?? "").trim();

  if (text === "สถานะ") {
    const rows = await query<{ name: string; classroom: string }>(
      `SELECT s.prefix || s.first_name || ' ' || s.last_name AS name, c.name AS classroom
         FROM parent_links p
         JOIN students s ON s.id = p.student_id
         JOIN classrooms c ON c.id = s.classroom_id
        WHERE p.line_user_id = $1`,
      [userId],
    );
    const msg = rows.length
      ? "นักเรียนที่ผูกไว้:\n" + rows.map((r) => `• ${r.name} (${r.classroom})`).join("\n")
      : "ยังไม่ได้ผูกบัญชีกับนักเรียนคนใด\nกรุณาพิมพ์รหัสผูกบัญชี 6 ตัวจากครูที่ปรึกษา";
    await replyMessage(replyToken, [{ type: "text", text: msg }]);
    return;
  }

  const code = text.replace(/\s+/g, "").toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(code)) {
    const student = await queryOne<{ id: number; name: string; classroom: string }>(
      `SELECT s.id, s.prefix || s.first_name || ' ' || s.last_name AS name, c.name AS classroom
         FROM students s JOIN classrooms c ON c.id = s.classroom_id
        WHERE s.link_code = $1 AND s.active`,
      [code],
    );
    if (!student) {
      await replyMessage(replyToken, [
        { type: "text", text: "❌ ไม่พบรหัสนี้ กรุณาตรวจสอบรหัสกับครูที่ปรึกษาอีกครั้ง" },
      ]);
      return;
    }
    const displayName = await getProfileName(userId);
    await query(
      `INSERT INTO parent_links (student_id, line_user_id, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (student_id, line_user_id) DO UPDATE SET display_name = EXCLUDED.display_name`,
      [student.id, userId, displayName],
    );
    await replyMessage(replyToken, [
      {
        type: "text",
        text: `✅ ผูกบัญชีเรียบร้อย\nนักเรียน: ${student.name}\nห้อง: ${student.classroom}\n\nท่านจะได้รับแจ้งผลการเช็คชื่อทุกวันทาง LINE นี้`,
      },
    ]);
    return;
  }

  await replyMessage(replyToken, [{ type: "text", text: WELCOME }]);
}
