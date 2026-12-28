"use client";

import { useActionState, useState } from "react";
import { Pencil, RefreshCw, UserCheck, UserRound, UserX, X } from "lucide-react";
import {
  regenerateLinkCode,
  setStudentActive,
  unlinkParent,
  updateStudent,
  type StudentFormState,
} from "@/app/actions";

export type StudentRowData = {
  id: number;
  student_code: string;
  prefix: string;
  first_name: string;
  last_name: string;
  link_code: string;
  active: boolean;
  parents: { id: number; display_name: string | null }[];
};

const PREFIXES = ["นาย", "นางสาว", "เด็กชาย", "เด็กหญิง", "นาง"];

const tinyButton =
  "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2";

export function StudentRow({ student }: { student: StudentRowData }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<StudentFormState, FormData>(
    async (prev, formData) => {
      const result = await updateStudent(prev, formData);
      if (result.ok) setEditing(false);
      return result;
    },
    {},
  );
  const name = `${student.prefix}${student.first_name} ${student.last_name}`;

  // เผื่อคำนำหน้าเดิมไม่อยู่ในรายการ จะได้ไม่ถูกเปลี่ยนโดยไม่ตั้งใจ
  const prefixes = PREFIXES.includes(student.prefix) ? PREFIXES : [student.prefix, ...PREFIXES];

  return (
    <>
      <tr className={`align-top ${student.active ? "" : "bg-slate-50 text-slate-500"}`}>
        <td className="px-4 py-3">{student.student_code}</td>
        <td className="px-4 py-3">
          <span className={student.active ? "font-medium" : "font-medium line-through"}>{name}</span>
          {!student.active && (
            <span className="ml-2 inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
              ปิดใช้งาน
            </span>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <code
              className={`rounded-md border px-2.5 py-1 font-mono text-base font-semibold tracking-widest ${
                student.active
                  ? "border-indigo-100 bg-indigo-50 text-indigo-900"
                  : "border-slate-200 bg-slate-100 text-slate-500"
              }`}
            >
              {student.link_code}
            </code>
            {student.active && (
              <form action={regenerateLinkCode}>
                <input type="hidden" name="studentId" value={student.id} />
                <button
                  className={`${tinyButton} border-indigo-100 bg-white text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 focus-visible:outline-indigo-500`}
                  title="สร้างรหัสใหม่ (รหัสเดิมจะใช้ไม่ได้)"
                  aria-label={`สร้างรหัสผูก LINE ใหม่สำหรับ ${name}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  สร้างใหม่
                </button>
              </form>
            )}
          </div>
        </td>
        <td className="px-4 py-3">
          {student.parents.length === 0 ? (
            <span className={student.active ? "text-amber-700" : ""}>ยังไม่ผูก</span>
          ) : (
            <ul className="space-y-1">
              {student.parents.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      student.active ? "text-emerald-700" : ""
                    }`}
                  >
                    <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                    {p.display_name ?? "ผู้ปกครอง"}
                  </span>
                  {student.active && (
                    <form action={unlinkParent}>
                      <input type="hidden" name="studentId" value={student.id} />
                      <input type="hidden" name="parentId" value={p.id} />
                      <button className="rounded-md border border-red-100 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500">
                        ยกเลิก
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {student.active ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  aria-expanded={editing}
                  className={`${tinyButton} border-[#cbd5ea] bg-white text-[#303d73] hover:border-[#8d9ac4] hover:bg-[#f3f5fb] focus-visible:outline-[#555da3]`}
                >
                  {editing ? (
                    <>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      ยกเลิก
                    </>
                  ) : (
                    <>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      แก้ไข
                    </>
                  )}
                </button>
                <form
                  action={setStudentActive}
                  onSubmit={(e) => {
                    if (
                      !confirm(
                        `ปิดใช้งาน ${name}?\n\nจะไม่แสดงในใบเช็คชื่ออีก ยกเว้นวันที่เช็คไปแล้ว ` +
                          `แต่ประวัติการเช็คชื่อเดิมยังอยู่ครบ และคืนสถานะได้ภายหลัง`,
                      )
                    ) {
                      e.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="studentId" value={student.id} />
                  <input type="hidden" name="active" value="false" />
                  <button
                    className={`${tinyButton} border-red-100 bg-red-50 text-red-700 hover:border-red-200 hover:bg-red-100 focus-visible:outline-red-500`}
                  >
                    <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                    ปิดใช้งาน
                  </button>
                </form>
              </>
            ) : (
              <form action={setStudentActive}>
                <input type="hidden" name="studentId" value={student.id} />
                <input type="hidden" name="active" value="true" />
                <button
                  className={`${tinyButton} border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100 focus-visible:outline-emerald-500`}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  คืนสถานะ
                </button>
              </form>
            )}
          </div>
        </td>
      </tr>

      {editing && (
        <tr className="bg-[#f7f8fc]">
          <td colSpan={5} className="px-4 py-4">
            <form action={action}>
              <input type="hidden" name="studentId" value={student.id} />
              <div className="grid gap-3 sm:grid-cols-[8rem_7rem_1fr_1fr_auto]">
                <input
                  name="studentCode"
                  defaultValue={student.student_code}
                  placeholder="รหัสนักเรียน"
                  className="input"
                  aria-label="รหัสนักเรียน"
                  required
                />
                <select
                  name="prefix"
                  defaultValue={student.prefix}
                  className="input"
                  aria-label="คำนำหน้า"
                >
                  {prefixes.map((p) => (
                    <option key={p} value={p}>
                      {p || "— ไม่มี —"}
                    </option>
                  ))}
                </select>
                <input
                  name="firstName"
                  defaultValue={student.first_name}
                  placeholder="ชื่อ"
                  className="input"
                  aria-label="ชื่อ"
                  required
                />
                <input
                  name="lastName"
                  defaultValue={student.last_name}
                  placeholder="นามสกุล"
                  className="input"
                  aria-label="นามสกุล"
                  required
                />
                <button className="btn-primary" disabled={pending}>
                  {pending ? "กำลังบันทึก..." : "บันทึก"}
                </button>
              </div>
              {state.error && <p className="mt-2 text-sm text-red-700">{state.error}</p>}
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
