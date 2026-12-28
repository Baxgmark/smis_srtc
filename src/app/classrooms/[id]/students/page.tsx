import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { getOwnClassroom, getStudentsWithParents } from "@/lib/data";
import { AppHeader, ClassroomTabs, PageLoading } from "@/components/app-header";
import { AddStudentForm } from "./add-student-form";
import { StudentRow } from "./student-row";

export default function StudentsPage(props: PageProps<"/classrooms/[id]/students">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ params }: PageProps<"/classrooms/[id]/students">) {
  const teacher = await requireTeacher();
  const { id } = await params;
  const classroom = await getOwnClassroom(teacher.id, Number(id));
  if (!classroom) notFound();
  const students = await getStudentsWithParents(classroom.id);
  const active = students.filter((s) => s.active);
  const linked = active.filter((s) => s.parents.length > 0).length;
  const inactive = students.length - active.length;

  return (
    <>
      <AppHeader teacher={teacher} />
      <main className="page-shell">
        <p className="section-kicker">จัดการข้อมูล · {classroom.department}</p>
        <h1 className="page-title mt-1">{classroom.name}</h1>
        <p className="page-subtitle">ข้อมูลนักเรียนและสถานะการเชื่อมต่อผู้ปกครอง</p>
        <ClassroomTabs id={classroom.id} active="students" />

        <section className="card mb-4 border-l-4 border-l-[#20266e] p-4 text-sm leading-relaxed sm:p-5">
          <h2 className="mb-2 font-bold text-[#20266e]">วิธีให้ผู้ปกครองรับแจ้งเตือนทาง LINE</h2>
          <ol className="list-decimal space-y-0.5 pl-5 text-black">
            <li>ผู้ปกครองเพิ่มเพื่อน LINE Official Account ของวิทยาลัย</li>
            <li>
              พิมพ์ <b>รหัสผูกบัญชี 6 ตัว</b> ของนักเรียน (ตามตารางด้านล่าง) ส่งในแชต
            </li>
            <li>ระบบตอบกลับยืนยัน — หลังจากนั้นจะได้รับแจ้งผลเช็คชื่อทุกวัน</li>
          </ol>
          <p className="mt-3 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            ผูกแล้ว {linked}/{active.length} คน · ผู้ปกครองหลายคนผูกกับนักเรียนคนเดียวกันได้
            {inactive > 0 && ` · ปิดใช้งาน ${inactive} คน`}
          </p>
        </section>

        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#f1f2f8] text-black">
              <tr>
                <th className="px-4 py-2 font-medium">รหัส</th>
                <th className="px-4 py-2 font-medium">ชื่อ-สกุล</th>
                <th className="px-4 py-2 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    รหัสผูก LINE
                  </span>
                </th>
                <th className="px-4 py-2 font-medium">ผู้ปกครองที่ผูกแล้ว</th>
                <th className="px-4 py-2 font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <StudentRow
                  key={s.id}
                  student={{
                    id: s.id,
                    student_code: s.student_code,
                    prefix: s.prefix,
                    first_name: s.first_name,
                    last_name: s.last_name,
                    link_code: s.link_code,
                    active: s.active,
                    parents: s.parents.map((p) => ({ id: p.id, display_name: p.display_name })),
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>

        <AddStudentForm classroomId={classroom.id} />
      </main>
    </>
  );
}
