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
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">
        <h1 className="mb-3 text-2xl font-semibold">
          {classroom.name}{" "}
          <span className="text-base font-normal text-slate-500">{classroom.department}</span>
        </h1>
        <ClassroomTabs id={classroom.id} active="history" />
        <p className="mb-3 text-sm text-slate-500">สรุป 30 วันล่าสุด · คลิกวันที่เพื่อดู/แก้ไข</p>
        {byDate.size === 0 ? (
          <div className="card p-6 text-slate-500">ยังไม่มีประวัติการเช็คชื่อ</div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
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
