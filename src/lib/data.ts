import "server-only";
import { randomBytes } from "node:crypto";
import { query, queryOne } from "./db";
import type { Status } from "./constants";

export type Classroom = {
  id: number;
  name: string;
  department: string | null;
  student_count: number;
};

export type StudentRow = {
  id: number;
  student_code: string;
  prefix: string;
  first_name: string;
  last_name: string;
  link_code: string;
  parent_count: number;
};

export type AttendanceRow = StudentRow & {
  status: Status | null;
  note: string | null;
  notified_status: Status | null;
  notified_note: string | null;
};

export function fullName(s: { prefix: string; first_name: string; last_name: string }) {
  return `${s.prefix}${s.first_name} ${s.last_name}`;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newLinkCode() {
  return Array.from(randomBytes(6), (x) => ALPHABET[x % ALPHABET.length]).join("");
}

export async function getTeacherClassrooms(teacherId: number) {
  return query<Classroom>(
    `SELECT c.id, c.name, c.department,
            (SELECT count(*)::int FROM students s WHERE s.classroom_id = c.id AND s.active) AS student_count
       FROM classrooms c
      WHERE c.advisor_id = $1
      ORDER BY c.name`,
    [teacherId],
  );
}

/** คืนห้องเรียนเฉพาะเมื่อครูคนนี้เป็นครูที่ปรึกษา */
export async function getOwnClassroom(teacherId: number, classroomId: number) {
  if (!Number.isInteger(classroomId)) return null;
  return queryOne<{ id: number; name: string; department: string | null }>(
    "SELECT id, name, department FROM classrooms WHERE id = $1 AND advisor_id = $2",
    [classroomId, teacherId],
  );
}

export async function getDaySummary(classroomId: number, date: string) {
  return query<{ status: Status; n: number }>(
    `SELECT a.status, count(*)::int AS n
       FROM attendance a JOIN students s ON s.id = a.student_id
      WHERE s.classroom_id = $1 AND a.date = $2
      GROUP BY a.status`,
    [classroomId, date],
  );
}

export async function getAttendanceSheet(classroomId: number, date: string) {
  return query<AttendanceRow>(
    `SELECT s.id, s.student_code, s.prefix, s.first_name, s.last_name, s.link_code,
            (SELECT count(*)::int FROM parent_links p WHERE p.student_id = s.id) AS parent_count,
            a.status, a.note, a.notified_status, a.notified_note
       FROM students s
       LEFT JOIN attendance a ON a.student_id = s.id AND a.date = $2
      WHERE s.classroom_id = $1 AND (s.active OR a.id IS NOT NULL)
      ORDER BY s.student_code`,
    [classroomId, date],
  );
}

export async function getStudentsWithParents(classroomId: number) {
  const students = await query<StudentRow & { active: boolean }>(
    `SELECT s.id, s.student_code, s.prefix, s.first_name, s.last_name, s.link_code, s.active,
            (SELECT count(*)::int FROM parent_links p WHERE p.student_id = s.id) AS parent_count
       FROM students s
      WHERE s.classroom_id = $1
      ORDER BY s.active DESC, s.student_code`,
    [classroomId],
  );
  const parents = await query<{
    id: number;
    student_id: number;
    display_name: string | null;
    linked_at: Date;
  }>(
    `SELECT p.id, p.student_id, p.display_name, p.linked_at
       FROM parent_links p JOIN students s ON s.id = p.student_id
      WHERE s.classroom_id = $1
      ORDER BY p.linked_at`,
    [classroomId],
  );
  return students.map((s) => ({ ...s, parents: parents.filter((p) => p.student_id === s.id) }));
}

export async function getHistory(classroomId: number, from: string, to: string) {
  return query<{ date: string; status: Status; n: number }>(
    `SELECT a.date, a.status, count(*)::int AS n
       FROM attendance a JOIN students s ON s.id = a.student_id
      WHERE s.classroom_id = $1 AND a.date BETWEEN $2 AND $3
      GROUP BY a.date, a.status
      ORDER BY a.date DESC`,
    [classroomId, from, to],
  );
}
