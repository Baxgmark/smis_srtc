"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { saveAttendance, type SaveState } from "@/app/actions";
import { STATUSES, STATUS_EMOJI, STATUS_LABEL, type Status } from "@/lib/constants";

type Row = {
  id: number;
  code: string;
  name: string;
  status: Status | null;
  note: string;
  notified: boolean;
  parentCount: number;
};

const COLORS: Record<Status, string> = {
  present: "peer-checked:bg-emerald-600 peer-checked:border-emerald-600",
  late: "peer-checked:bg-amber-500 peer-checked:border-amber-500",
  absent: "peer-checked:bg-red-600 peer-checked:border-red-600",
  leave: "peer-checked:bg-sky-600 peer-checked:border-sky-600",
};

export function AttendanceForm({
  classroomId,
  date,
  today,
  rows,
}: {
  classroomId: number;
  date: string;
  today: string;
  rows: Row[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<SaveState, FormData>(saveAttendance, {});
  // ค่าเริ่มต้น: ใครยังไม่ถูกเช็ค ให้เป็น "มาเรียน"
  const [statuses, setStatuses] = useState<Record<number, Status>>(() =>
    Object.fromEntries(rows.map((r) => [r.id, r.status ?? "present"])),
  );

  const counts = STATUSES.map((s) => [s, Object.values(statuses).filter((v) => v === s).length] as const);
  const isNew = rows.every((r) => r.status === null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="classroomId" value={classroomId} />
      <input type="hidden" name="date" value={date} />

      <div className="card flex flex-wrap items-end justify-between gap-3 p-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">วันที่เช็คชื่อ</span>
          <input
            type="date"
            className="input"
            value={date}
            max={today}
            onChange={(e) => e.target.value && router.push(`?date=${e.target.value}`)}
          />
        </label>
        <div className="flex flex-wrap gap-2 text-sm">
          {counts.map(([s, n]) => (
            <span key={s} className="rounded-full bg-slate-100 px-3 py-1">
              {STATUS_EMOJI[s]} {STATUS_LABEL[s]} <b>{n}</b>
            </span>
          ))}
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setStatuses(Object.fromEntries(rows.map((r) => [r.id, "present"])))}
        >
          มาเรียนทั้งหมด
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="card p-6 text-slate-500">ยังไม่มีนักเรียนในห้องนี้</div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {rows.map((r, i) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  <span className="mr-2 text-slate-400">{i + 1}.</span>
                  {r.name}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>รหัส {r.code}</span>
                  {r.parentCount > 0 ? (
                    <span className="text-emerald-700">LINE ผู้ปกครอง {r.parentCount} บัญชี</span>
                  ) : (
                    <span className="text-amber-700">ผู้ปกครองยังไม่ผูก LINE</span>
                  )}
                  {r.notified && <span className="text-sky-700">✓ แจ้งแล้ว</span>}
                </div>
              </div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={`สถานะ ${r.name}`}>
                {STATUSES.map((s) => (
                  <label key={s} className="cursor-pointer">
                    <input
                      type="radio"
                      name={`status_${r.id}`}
                      value={s}
                      checked={statuses[r.id] === s}
                      onChange={() => setStatuses((prev) => ({ ...prev, [r.id]: s }))}
                      className="peer sr-only"
                    />
                    <span
                      className={`block rounded-lg border border-slate-300 px-3 py-1.5 text-sm peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-300 ${COLORS[s]}`}
                    >
                      {STATUS_LABEL[s]}
                    </span>
                  </label>
                ))}
              </div>
              <input
                name={`note_${r.id}`}
                defaultValue={r.note}
                placeholder="หมายเหตุ"
                maxLength={200}
                className="input md:w-44"
              />
            </li>
          ))}
        </ul>
      )}

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <Result state={state} />
          <button className="btn-primary min-w-48" disabled={pending || rows.length === 0}>
            {pending ? "กำลังบันทึกและส่ง LINE..." : isNew ? "บันทึกและแจ้งผู้ปกครอง" : "บันทึกการแก้ไข"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Result({ state }: { state: SaveState }) {
  if (state.error) return <p className="text-sm text-red-700">{state.error}</p>;
  if (!state.ok || !state.notify) {
    return (
      <p className="text-sm text-slate-500">
        บันทึกแล้วระบบจะส่ง LINE แจ้งผู้ปกครองทุกคนอัตโนมัติ (ส่งซ้ำเฉพาะคนที่สถานะเปลี่ยน)
      </p>
    );
  }
  const n = state.notify;
  return (
    <p className="text-sm text-emerald-700">
      ✓ บันทึก {state.saved} คน · ส่ง LINE {n.sent} ข้อความ
      {n.dryRun > 0 && ` · ทดลอง ${n.dryRun}`}
      {n.failed > 0 && <span className="text-red-700"> · ส่งไม่สำเร็จ {n.failed}</span>}
      {n.noParent > 0 && <span className="text-amber-700"> · ไม่มี LINE ผู้ปกครอง {n.noParent} คน</span>}
    </p>
  );
}
