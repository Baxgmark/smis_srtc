import { query, queryOne } from "@/lib/db";
import { getProfileName, replyMessage, verifySignature } from "@/lib/line";

// ตั้ง Webhook URL ใน LINE Developers Console เป็น https://<โดเมน>/api/line/webhook

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { type: string; userId?: string };
  message?: { type: string; text?: string };
  postback?: { data: string };
};

const WELCOME =
  "สวัสดีครับ ระบบแจ้งผลเช็คชื่อนักเรียน\n" +
  "กดปุ่ม \"ลงทะเบียน\" ที่เมนูด้านล่าง หรือพิมพ์รหัสนักเรียนส่งมาได้เลย เพื่อรับแจ้งเตือนการมาเรียนของบุตรหลาน\n\n" +
  "พิมพ์ \"สถานะ\" เพื่อดูรายชื่อนักเรียนที่ลงทะเบียนไว้";

const ASK_CODE = "กรุณาพิมพ์รหัสนักเรียนของบุตรหลาน แล้วกดส่ง";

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

  if (event.type === "postback") {
    // data ของปุ่มใน rich menu กำหนดไว้ที่ scripts/line-rich-menu.mjs
    const data = event.postback?.data ?? "";
    if (data === "register") {
      await replyMessage(replyToken, [{ type: "text", text: ASK_CODE }]);
    } else if (data === "status") {
      await replyStatus(userId, replyToken);
    } else if (/^unlink:\d+$/.test(data)) {
      await query("DELETE FROM parent_links WHERE student_id = $1 AND line_user_id = $2", [
        Number(data.slice("unlink:".length)),
        userId,
      ]);
      await replyMessage(replyToken, [
        { type: "text", text: "ยกเลิกการลงทะเบียนแล้ว หากต้องการลงทะเบียนใหม่ พิมพ์รหัสนักเรียนได้เลย" },
      ]);
    }
    return;
  }

  if (event.type !== "message" || event.message?.type !== "text") return;
  const text = (event.message.text ?? "").trim();

  if (text === "สถานะ") {
    await replyStatus(userId, replyToken);
  } else if (/\d/.test(text)) {
    await register(userId, replyToken, text.replace(/\s+/g, ""));
  } else {
    await replyMessage(replyToken, [{ type: "text", text: WELCOME }]);
  }
}

async function replyStatus(userId: string, replyToken: string) {
  const rows = await query<{ name: string; classroom: string }>(
    `SELECT s.prefix || s.first_name || ' ' || s.last_name AS name, c.name AS classroom
       FROM parent_links p
       JOIN students s ON s.id = p.student_id
       JOIN classrooms c ON c.id = s.classroom_id
      WHERE p.line_user_id = $1
      ORDER BY s.student_code`,
    [userId],
  );
  const text = rows.length
    ? "นักเรียนที่ลงทะเบียนไว้:\n" + rows.map((r) => `• ${r.name} (${r.classroom})`).join("\n")
    : `ยังไม่ได้ลงทะเบียนกับนักเรียนคนใด\n${ASK_CODE}`;
  await replyMessage(replyToken, [{ type: "text", text }]);
}

async function register(userId: string, replyToken: string, studentCode: string) {
  const student = await queryOne<{ id: number; name: string; classroom: string }>(
    `SELECT s.id, s.prefix || s.first_name || ' ' || s.last_name AS name, c.name AS classroom
       FROM students s JOIN classrooms c ON c.id = s.classroom_id
      WHERE s.student_code = $1 AND s.active`,
    [studentCode],
  );
  if (!student) {
    await replyMessage(replyToken, [
      { type: "text", text: "ไม่พบรหัสนักเรียนนี้ กรุณาตรวจสอบแล้วพิมพ์ใหม่อีกครั้ง หรือสอบถามครูที่ปรึกษา" },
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
      text: `ลงทะเบียนเรียบร้อย\nนักเรียน: ${student.name}\nห้อง: ${student.classroom}\n\nท่านจะได้รับแจ้งผลการเช็คชื่อทาง LINE นี้\nหากไม่ใช่บุตรหลานของท่าน กรุณากดปุ่ม "ไม่ใช่ ยกเลิก" ด้านล่าง`,
      quickReply: {
        items: [
          {
            type: "action",
            action: {
              type: "postback",
              label: "ไม่ใช่ ยกเลิก",
              data: `unlink:${student.id}`,
              displayText: "ไม่ใช่ ยกเลิก",
            },
          },
        ],
      },
    },
  ]);
}
