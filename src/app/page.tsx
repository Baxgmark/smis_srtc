import Link from "next/link";
import { Suspense } from "react";
import { requireTeacher } from "@/lib/auth";
import { getDaySummary, getTeacherClassrooms } from "@/lib/data";
import { STATUS_LABEL, STATUSES, formatThaiDate, todayBangkok } from "@/lib/constants";
import { AppHeader, PageLoading } from "@/components/app-header";

export default function HomePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const teacher = await requireTeacher();
  const today = todayBangkok();
  const classrooms = await getTeacherClassrooms(teacher.id);
  const summaries = await Promise.all(classrooms.map((c) => getDaySummary(c.id, today)));

  return (
    <>
      <AppHeader teacher={teacher} />
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">
        <h1 className="text-2xl font-semibold">สวัสดี {teacher.full_name}</h1>
        <p className="mt-1 text-slate-500">วันนี้ {formatThaiDate(today)}</p>

        {classrooms.length === 0 ? (
          <div className="card mt-6 p-6 text-slate-500">
            ยังไม่มีห้องเรียนที่คุณเป็นครูที่ปรึกษา กรุณาติดต่อผู้ดูแลระบบ
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {classrooms.map((c, i) => {
              const counts = Object.fromEntries(summaries[i].map((s) => [s.status, s.n]));
              const checked = summaries[i].reduce((a, s) => a + s.n, 0);
              const done = checked >= c.student_count && c.student_count > 0;
              return (
                <div key={c.id} className="card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold">{c.name}</h2>
                      <p className="text-sm text-slate-500">
                        {c.department} · {c.student_count} คน
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        done ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {done ? "เช็คชื่อแล้ว" : `ยังไม่เช็ค ${c.student_count - checked} คน`}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
                    {STATUSES.map((s) => (
                      <div key={s} className="rounded-lg bg-slate-50 py-2">
                        <dt className="text-xs text-slate-500">{STATUS_LABEL[s]}</dt>
                        <dd className="text-lg font-semibold">{counts[s] ?? 0}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/classrooms/${c.id}/attendance`} className="btn-primary flex-1">
                      เช็คชื่อวันนี้
                    </Link>
                    <Link href={`/classrooms/${c.id}/students`} className="btn-ghost">
                      นักเรียน
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
