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
      <main className="page-shell">
        <section className="mb-6 overflow-hidden rounded-md bg-[#20266e] text-white shadow-md">
          <div className="relative px-5 py-6 sm:px-8 sm:py-8">
            <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="absolute -right-2 -top-8 h-40 w-40 rounded-full border border-white/10" />
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">สวัสดี {teacher.full_name}</h1>
            <p className="mt-1 text-sm text-indigo-100">ภาพรวมการเช็คชื่อห้องเรียน · {formatThaiDate(today)}</p>
          </div>
          <div className="grid grid-cols-2 border-t border-white/15 bg-white/5 sm:grid-cols-3">
            <div className="px-5 py-3 sm:px-8"><p className="text-xs text-indigo-200">ห้องที่รับผิดชอบ</p><p className="mt-0.5 text-xl font-bold">{classrooms.length} <span className="text-sm font-normal">ห้อง</span></p></div>
            <div className="border-l border-white/15 px-5 py-3 sm:px-8"><p className="text-xs text-indigo-200">นักเรียนทั้งหมด</p><p className="mt-0.5 text-xl font-bold">{classrooms.reduce((sum, c) => sum + c.student_count, 0)} <span className="text-sm font-normal">คน</span></p></div>
            <div className="hidden border-l border-white/15 px-5 py-3 sm:block sm:px-8"><p className="text-xs text-indigo-200">วันที่</p><p className="mt-1 text-sm font-semibold">{formatThaiDate(today)}</p></div>
          </div>
        </section>

        <div className="mb-3 flex items-end justify-between gap-3">
          <div><p className="section-kicker">Classroom overview</p><h2 className="mt-1 text-lg font-bold text-slate-800">ห้องเรียนที่ดูแล</h2></div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-black">{classrooms.length} ห้องเรียน</span>
        </div>

        {classrooms.length === 0 ? (
          <div className="card mt-4 border-dashed p-8 text-center text-black">
            ยังไม่มีห้องเรียนที่คุณเป็นครูที่ปรึกษา กรุณาติดต่อผู้ดูแลระบบ
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {classrooms.map((c, i) => {
              const counts = Object.fromEntries(summaries[i].map((s) => [s.status, s.n]));
              const checked = summaries[i].reduce((a, s) => a + s.n, 0);
              const done = checked >= c.student_count && c.student_count > 0;
              return (
                <div key={c.id} className="card overflow-hidden border-slate-300">
                  <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">{c.name}</h2>
                      <p className="text-sm text-black">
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
                      <div key={s} className="rounded-lg border border-slate-100 bg-slate-50 py-2">
                        <dt className="text-xs text-black">{STATUS_LABEL[s]}</dt>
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
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
