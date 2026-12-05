import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { getHistory, getOwnClassroom } from "@/lib/data";
import { STATUSES, STATUS_LABEL, formatThaiDate, todayBangkok } from "@/lib/constants";
import { AppHeader, ClassroomTabs, PageLoading } from "@/components/app-header";

export default function HistoryPage(props: PageProps<"/classrooms/[id]/history">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PageProps<"/classrooms/[id]/history">) {
  const teacher = await requireTeacher();
  const { id } = await params;
  const classroom = await getOwnClassroom(teacher.id, Number(id));
  if (!classroom) notFound();

  const to = todayBangkok();
  const fromDate = new Date(`${to}T00:00:00Z`);
  fromDate.setUTCDate(fromDate.getUTCDate() - 30);
  const from = fromDate.toISOString().slice(0, 10);
  const rows = await getHistory(classroom.id, from, to);

  const byDate = new Map<string, Record<string, number>>();
  for (const r of rows) {
    const d = byDate.get(r.date) ?? {};
    d[r.status] = r.n;
    byDate.set(r.date, d);
  }

  return (
    <>
      <AppHeader teacher={teacher} />
      <main className="page-shell">
        <p className="section-kicker">รายงานการเข้าเรียน · {classroom.department}</p>
        <h1 className="page-title mt-1">{classroom.name}</h1>
        <p className="page-subtitle">ตรวจสอบภาพรวมการเช็คชื่อย้อนหลังของห้องเรียน</p>
        <ClassroomTabs id={classroom.id} active="history" />
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-black">คลิกวันที่เพื่อดูหรือแก้ไขรายการเช็คชื่อ</p><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">30 วันล่าสุด</span></div>
        {byDate.size === 0 ? (
          <div className="card p-6 text-black">ยังไม่มีประวัติการเช็คชื่อ</div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-[#f1f2f8] text-black">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">วันที่</th>
                  {STATUSES.map((s) => (
                    <th key={s} className="px-4 py-2 text-right font-medium">
                      {STATUS_LABEL[s]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...byDate.entries()].map(([date, c]) => (
                  <tr key={date}>
                    <td className="px-4 py-2">
                      <Link
                        href={`/classrooms/${classroom.id}/attendance?date=${date}`}
                        className="text-emerald-700 underline"
                      >
                        {formatThaiDate(date)}
                      </Link>
                    </td>
                    {STATUSES.map((s) => (
                      <td key={s} className="px-4 py-2 text-right tabular-nums">
                        {c[s] ?? 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
