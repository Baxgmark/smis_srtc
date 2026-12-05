"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, CheckCircle2, Clock3, FileText, XCircle, type LucideIcon } from "lucide-react";
import { saveAttendance, type SaveState } from "@/app/actions";
import { STATUSES, STATUS_LABEL, type Status } from "@/lib/constants";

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
  present: "peer-checked:bg-green-600 peer-checked:border-green-600 peer-checked:hover:bg-green-600 peer-checked:hover:border-green-600",
  late: "peer-checked:bg-amber-500 peer-checked:border-amber-500 peer-checked:hover:bg-amber-500 peer-checked:hover:border-amber-500",
  absent: "peer-checked:bg-red-600 peer-checked:border-red-600 peer-checked:hover:bg-red-600 peer-checked:hover:border-red-600",
  leave: "peer-checked:bg-sky-600 peer-checked:border-sky-600 peer-checked:hover:bg-sky-600 peer-checked:hover:border-sky-600",
};

const STATUS_ICONS: Record<Status, LucideIcon> = {
  present: CheckCircle2,
  late: Clock3,
  absent: XCircle,
  leave: FileText,
};

const STATUS_ICON_COLORS: Record<Status, string> = {
  present: "text-green-600",
  late: "text-amber-600",
  absent: "text-red-600",
  leave: "text-sky-600",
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
          {counts.map(([s, n]) => {
            const Icon = STATUS_ICONS[s];
            return (
              <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1">
                <Icon className={`h-4 w-4 ${STATUS_ICON_COLORS[s]}`} aria-hidden="true" />
                {STATUS_LABEL[s]} <b>{n}</b>
              </span>
            );
          })}
        </div>
        <button
          type="button"
          className="btn border border-green-200 bg-green-600 text-white hover:border-green-700 hover:bg-green-700 focus-visible:outline-green-600"
          onClick={() => setStatuses(Object.fromEntries(rows.map((r) => [r.id, "present"])))}
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />มาเรียนทั้งหมด
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="card p-6 text-black">ยังไม่มีนักเรียนในห้องนี้</div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {rows.map((r, i) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  <span className="mr-2 ">{i + 1}.</span>
                  {r.name}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-sky-700 ">
                  <span >รหัส {r.code}</span>
                  {r.parentCount > 0 ? (
                    <span className="text-emerald-700">LINE ผู้ปกครอง {r.parentCount} บัญชี</span>
                  ) : (
                    <span className="text-amber-700">ผู้ปกครองยังไม่ผูก LINE</span>
                  )}
                  {r.notified && <span className="inline-flex items-center gap-1 text-sky-700"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />แจ้งแล้ว</span>}
                </div>
              </div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={`สถานะ ${r.name}`}>
                {STATUSES.map((s) => {
                  const Icon = STATUS_ICONS[s];
                  return (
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
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-black transition hover:bg-slate-50 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-green-300 ${COLORS[s]}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />{STATUS_LABEL[s]}
                    </span>
                  </label>
                  );
                })}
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
      <p className="text-sm text-black">
        บันทึกแล้วระบบจะส่ง LINE แจ้งผู้ปกครองทุกคนอัตโนมัติ (ส่งซ้ำเฉพาะคนที่สถานะเปลี่ยน)
      </p>
    );
  }
  const n = state.notify;
  return (
    <p className="text-sm text-emerald-700">
      <CheckCircle2 className="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden="true" />บันทึก {state.saved} คน · ส่ง LINE {n.sent} ข้อความ
      {n.dryRun > 0 && ` · ทดลอง ${n.dryRun}`}
      {n.failed > 0 && <span className="text-red-700"> · ส่งไม่สำเร็จ {n.failed}</span>}
      {n.noParent > 0 && <span className="text-amber-700"> · ไม่มี LINE ผู้ปกครอง {n.noParent} คน</span>}
    </p>
  );
}
