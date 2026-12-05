import "server-only";
import { query } from "./db";
import { pushMessage } from "./line";
import { STATUS_EMOJI, STATUS_LABEL, formatThaiDate, type Status } from "./constants";

type Pending = {
  attendance_id: number;
  status: Status;
  note: string | null;
  date: string;
  student_code: string;
  prefix: string;
  first_name: string;
  last_name: string;
  classroom_name: string;
  teacher_name: string | null;
  line_user_id: string;
};

export type NotifySummary = {
  students: number; // จำนวนนักเรียนที่ต้องแจ้ง
  sent: number;
  dryRun: number;
  failed: number;
  noParent: number; // นักเรียนที่ยังไม่มีผู้ปกครองผูก LINE
};

function buildText(p: Pending) {
  const lines = [
    "📋 แจ้งผลการเช็คชื่อ",
    `นักเรียน: ${p.prefix}${p.first_name} ${p.last_name}`,
    `รหัส: ${p.student_code}  ห้อง: ${p.classroom_name}`,
    `วันที่: ${formatThaiDate(p.date)}`,
    `สถานะ: ${STATUS_EMOJI[p.status]} ${STATUS_LABEL[p.status]}`,
  ];
  if (p.note) lines.push(`หมายเหตุ: ${p.note}`);
  if (p.teacher_name) lines.push(`ครูที่ปรึกษา: ${p.teacher_name}`);
  return lines.join("\n");
}

async function runLimited<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  });
  await Promise.all(workers);
}

/**
 * ส่ง LINE แจ้งผู้ปกครองสำหรับรายการเช็คชื่อที่ยังไม่เคยแจ้ง
 * หรือสถานะ/หมายเหตุเปลี่ยนจากที่แจ้งไปแล้ว (แจ้งทุกสถานะ รวม "มาเรียน")
 */
export async function notifyParents(classroomId: number, date: string): Promise<NotifySummary> {
  const rows = await query<Pending & { has_parent: boolean }>(
    `SELECT a.id AS attendance_id, a.status, a.note, a.date,
            s.student_code, s.prefix, s.first_name, s.last_name,
            c.name AS classroom_name, t.full_name AS teacher_name,
            p.line_user_id, (p.id IS NOT NULL) AS has_parent
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       JOIN classrooms c ON c.id = s.classroom_id
       LEFT JOIN teachers t ON t.id = a.checked_by
       LEFT JOIN parent_links p ON p.student_id = s.id
      WHERE s.classroom_id = $1 AND a.date = $2 AND s.active
        AND (a.notified_status IS DISTINCT FROM a.status
             OR a.notified_note IS DISTINCT FROM a.note)`,
    [classroomId, date],
  );

  const summary: NotifySummary = { students: 0, sent: 0, dryRun: 0, failed: 0, noParent: 0 };
  const byAttendance = new Map<number, Pending[]>();
  for (const r of rows) {
    if (!byAttendance.has(r.attendance_id)) {
      byAttendance.set(r.attendance_id, []);
      summary.students++;
    }
    if (r.has_parent) byAttendance.get(r.attendance_id)!.push(r);
  }

  const jobs: Pending[] = [];
  for (const list of byAttendance.values()) {
    if (list.length === 0) summary.noParent++;
    jobs.push(...list);
  }

  const okAttendance = new Set<number>();
  const failedAttendance = new Set<number>();

  await runLimited(jobs, 8, async (job) => {
    try {
      const result = await pushMessage(job.line_user_id, [{ type: "text", text: buildText(job) }]);
      if (result === "sent") summary.sent++;
      else summary.dryRun++;
      okAttendance.add(job.attendance_id);
      await query(
        "INSERT INTO notification_log (attendance_id, line_user_id, result) VALUES ($1, $2, $3)",
        [job.attendance_id, job.line_user_id, result],
      );
    } catch (e) {
      summary.failed++;
      failedAttendance.add(job.attendance_id);
      await query(
        "INSERT INTO notification_log (attendance_id, line_user_id, result, error) VALUES ($1, $2, 'failed', $3)",
        [job.attendance_id, job.line_user_id, String(e).slice(0, 1000)],
      );
    }
  });

  // บันทึกว่าแจ้งแล้ว เฉพาะรายการที่ส่งสำเร็จทุกบัญชี (ที่ล้มเหลวจะลองใหม่ตอนบันทึกครั้งถัดไป)
  const done = [...okAttendance].filter((id) => !failedAttendance.has(id));
  if (done.length) {
    await query(
      `UPDATE attendance SET notified_status = status, notified_note = note, notified_at = now()
        WHERE id = ANY($1::int[])`,
      [done],
    );
  }
  return summary;
}
