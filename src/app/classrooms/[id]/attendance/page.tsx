import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { fullName, getAttendanceSheet, getOwnClassroom } from "@/lib/data";
import { isIsoDate, todayBangkok } from "@/lib/constants";
import { isLineConfigured } from "@/lib/line";
import { AppHeader, ClassroomTabs, PageLoading } from "@/components/app-header";
import { AttendanceForm } from "./attendance-form";

export default function AttendancePage(props: PageProps<"/classrooms/[id]/attendance">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/classrooms/[id]/attendance">) {
  const teacher = await requireTeacher();
  const { id } = await params;
  const sp = await searchParams;
  const classroom = await getOwnClassroom(teacher.id, Number(id));
  if (!classroom) notFound();

  const today = todayBangkok();
  const date = isIsoDate(sp.date) && sp.date <= today ? sp.date : today;
  const sheet = await getAttendanceSheet(classroom.id, date);

  return (
    <>
      <AppHeader teacher={teacher} />
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">
        <h1 className="mb-3 text-2xl font-semibold">
          {classroom.name}{" "}
          <span className="text-base font-normal text-slate-500">{classroom.department}</span>
        </h1>
        <ClassroomTabs id={classroom.id} active="attendance" />
        {!isLineConfigured() && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            ยังไม่ได้ตั้งค่า LINE Messaging API — ระบบจะบันทึกการแจ้งเตือนแบบทดลอง (dry-run) ไม่ส่งจริง
          </p>
        )}
        <AttendanceForm
          key={date}
          classroomId={classroom.id}
          date={date}
          today={today}
          rows={sheet.map((r) => ({
            id: r.id,
            code: r.student_code,
            name: fullName(r),
            status: r.status,
            note: r.note ?? "",
            notified:
              r.notified_status !== null &&
              r.notified_status === r.status &&
              (r.notified_note ?? "") === (r.note ?? ""),
            parentCount: r.parent_count,
          }))}
        />
      </main>
    </>
  );
}
