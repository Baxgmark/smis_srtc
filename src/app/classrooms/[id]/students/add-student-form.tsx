"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { addStudent, type StudentFormState } from "@/app/actions";

export function AddStudentForm({ classroomId }: { classroomId: number }) {
  const [state, action, pending] = useActionState<StudentFormState, FormData>(addStudent, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok, state.at]);

  return (
    <form ref={formRef} action={action} className="card mt-4 p-4">
      <h2 className="mb-3 font-semibold">เพิ่มนักเรียน</h2>
      <input type="hidden" name="classroomId" value={classroomId} />
      <div className="grid gap-3 sm:grid-cols-[8rem_7rem_1fr_1fr_auto]">
        <input name="studentCode" placeholder="รหัสนักเรียน" className="input" required />
        <select name="prefix" className="input" defaultValue="นาย">
          <option>นาย</option>
          <option>นางสาว</option>
          <option>เด็กชาย</option>
          <option>เด็กหญิง</option>
          <option>นาง</option>
        </select>
        <input name="firstName" placeholder="ชื่อ" className="input" required />
        <input name="lastName" placeholder="นามสกุล" className="input" required />
        <button className="btn-primary" disabled={pending}>
          {pending ? "กำลังเพิ่ม..." : "เพิ่ม"}
        </button>
      </div>
      {state.error && <p className="mt-2 text-sm text-red-700">{state.error}</p>}
      {state.ok && <p className="mt-2 inline-flex items-center gap-1 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />เพิ่มนักเรียนแล้ว</p>}
    </form>
  );
}
