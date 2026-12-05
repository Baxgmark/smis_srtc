import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { fullName, getOwnClassroom, getStudentsWithParents } from "@/lib/data";
import { regenerateLinkCode, unlinkParent } from "@/app/actions";
import { AppHeader, ClassroomTabs, PageLoading } from "@/components/app-header";
import { AddStudentForm } from "./add-student-form";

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
  const linked = students.filter((s) => s.parents.length > 0).length;

  return (
    <>
      <AppHeader teacher={teacher} />
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">
        <h1 className="mb-3 text-2xl font-semibold">
          {classroom.name}{" "}
          <span className="text-base font-normal text-slate-500">{classroom.department}</span>
        </h1>
        <ClassroomTabs id={classroom.id} active="students" />

        <section className="card mb-4 p-4 text-sm leading-relaxed">
          <h2 className="mb-1 font-semibold">วิธีให้ผู้ปกครองรับแจ้งเตือนทาง LINE</h2>
          <ol className="list-decimal space-y-0.5 pl-5 text-slate-600">
            <li>ผู้ปกครองเพิ่มเพื่อน LINE Official Account ของวิทยาลัย</li>
            <li>
              พิมพ์ <b>รหัสผูกบัญชี 6 ตัว</b> ของนักเรียน (ตามตารางด้านล่าง) ส่งในแชต
            </li>
            <li>ระบบตอบกลับยืนยัน — หลังจากนั้นจะได้รับแจ้งผลเช็คชื่อทุกวัน</li>
          </ol>
          <p className="mt-2 text-slate-500">
            ผูกแล้ว {linked}/{students.length} คน · ผู้ปกครองหลายคนผูกกับนักเรียนคนเดียวกันได้
          </p>
        </section>

        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2 font-medium">รหัส</th>
                <th className="px-4 py-2 font-medium">ชื่อ-สกุล</th>
                <th className="px-4 py-2 font-medium">รหัสผูก LINE</th>
                <th className="px-4 py-2 font-medium">ผู้ปกครองที่ผูกแล้ว</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="px-4 py-3 text-slate-500">{s.student_code}</td>
                  <td className="px-4 py-3 font-medium">{fullName(s)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <code className="rounded bg-slate-100 px-2 py-1 font-mono text-base tracking-widest">
                        {s.link_code}
                      </code>
                      <form action={regenerateLinkCode}>
                        <input type="hidden" name="studentId" value={s.id} />
                        <button
                          className="text-xs text-slate-500 underline hover:text-slate-800"
                          title="สร้างรหัสใหม่ (รหัสเดิมจะใช้ไม่ได้)"
                        >
                          สร้างใหม่
                        </button>
                      </form>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {s.parents.length === 0 ? (
                      <span className="text-amber-700">ยังไม่ผูก</span>
                    ) : (
                      <ul className="space-y-1">
                        {s.parents.map((p) => (
                          <li key={p.id} className="flex items-center gap-2">
                            <span className="text-emerald-700">● {p.display_name ?? "ผู้ปกครอง"}</span>
                            <form action={unlinkParent}>
                              <input type="hidden" name="studentId" value={s.id} />
                              <input type="hidden" name="parentId" value={p.id} />
                              <button className="text-xs text-red-600 underline">ยกเลิก</button>
                            </form>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <AddStudentForm classroomId={classroom.id} />
      </main>
    </>
  );
}
