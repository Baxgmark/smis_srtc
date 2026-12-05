"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { pool, query, queryOne } from "@/lib/db";
import {
  createSession,
  destroySession,
  requireTeacher,
  verifyPassword,
} from "@/lib/auth";
import { getOwnClassroom, newLinkCode } from "@/lib/data";
import { isIsoDate, isStatus, todayBangkok } from "@/lib/constants";
import { notifyParents, type NotifySummary } from "@/lib/notify";

/* ---------- เข้าสู่ระบบ ---------- */

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" };

  const teacher = await queryOne<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM teachers WHERE username = $1",
    [username],
  );
  if (!teacher || !(await verifyPassword(password, teacher.password_hash))) {
    return { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" };
  }
  await createSession(teacher.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/* ---------- เช็คชื่อ ---------- */

export type SaveState = {
  ok?: boolean;
  error?: string;
  saved?: number;
  notify?: NotifySummary;
  at?: number;
};

export async function saveAttendance(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const teacher = await requireTeacher();
  const classroomId = Number(formData.get("classroomId"));
  const date = String(formData.get("date") ?? "");

  const classroom = await getOwnClassroom(teacher.id, classroomId);
  if (!classroom) return { error: "ไม่พบห้องเรียน หรือคุณไม่ใช่ครูที่ปรึกษาห้องนี้" };
  if (!isIsoDate(date)) return { error: "วันที่ไม่ถูกต้อง" };
  if (date > todayBangkok()) return { error: "เช็คชื่อล่วงหน้าไม่ได้" };

  const valid = await query<{ id: number }>(
    "SELECT id FROM students WHERE classroom_id = $1 AND active",
    [classroomId],
  );
  const entries: { studentId: number; status: string; note: string | null }[] = [];
  for (const { id } of valid) {
    const status = formData.get(`status_${id}`);
    if (!isStatus(status)) continue;
    const note = String(formData.get(`note_${id}`) ?? "").trim().slice(0, 200) || null;
    entries.push({ studentId: id, status, note });
  }
  if (entries.length === 0) return { error: "ยังไม่ได้เลือกสถานะนักเรียน" };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const e of entries) {
      await client.query(
        `INSERT INTO attendance (student_id, date, status, note, checked_by)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (student_id, date) DO UPDATE
           SET status = EXCLUDED.status, note = EXCLUDED.note,
               checked_by = EXCLUDED.checked_by, checked_at = now()`,
        [e.studentId, date, e.status, e.note, teacher.id],
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" };
  } finally {
    client.release();
  }

  const notify = await notifyParents(classroomId, date);
  refresh();
  return { ok: true, saved: entries.length, notify, at: Date.now() };
}

/* ---------- จัดการนักเรียน / การผูก LINE ---------- */

async function ownStudent(teacherId: number, studentId: number) {
  return queryOne<{ id: number; classroom_id: number }>(
    `SELECT s.id, s.classroom_id FROM students s
       JOIN classrooms c ON c.id = s.classroom_id
      WHERE s.id = $1 AND c.advisor_id = $2`,
    [studentId, teacherId],
  );
}

export async function regenerateLinkCode(formData: FormData) {
  const teacher = await requireTeacher();
  const student = await ownStudent(teacher.id, Number(formData.get("studentId")));
  if (!student) return;
  await query("UPDATE students SET link_code = $1 WHERE id = $2", [newLinkCode(), student.id]);
  refresh();
}

export async function unlinkParent(formData: FormData) {
  const teacher = await requireTeacher();
  const student = await ownStudent(teacher.id, Number(formData.get("studentId")));
  if (!student) return;
  await query("DELETE FROM parent_links WHERE id = $1 AND student_id = $2", [
    Number(formData.get("parentId")),
    student.id,
  ]);
  refresh();
}

export type AddStudentState = { error?: string; ok?: boolean; at?: number };

export async function addStudent(
  _prev: AddStudentState,
  formData: FormData,
): Promise<AddStudentState> {
  const teacher = await requireTeacher();
  const classroom = await getOwnClassroom(teacher.id, Number(formData.get("classroomId")));
  if (!classroom) return { error: "ไม่พบห้องเรียน" };

  const code = String(formData.get("studentCode") ?? "").trim();
  const prefix = String(formData.get("prefix") ?? "").trim();
  const first = String(formData.get("firstName") ?? "").trim();
  const last = String(formData.get("lastName") ?? "").trim();
  if (!code || !first || !last) return { error: "กรอกรหัส ชื่อ และนามสกุลให้ครบ" };

  const exists = await queryOne("SELECT 1 FROM students WHERE student_code = $1", [code]);
  if (exists) return { error: `รหัสนักเรียน ${code} มีอยู่แล้ว` };

  await query(
    `INSERT INTO students (student_code, prefix, first_name, last_name, classroom_id, link_code)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [code, prefix, first, last, classroom.id, newLinkCode()],
  );
  refresh();
  return { ok: true, at: Date.now() };
}
