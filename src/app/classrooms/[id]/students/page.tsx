import { Suspense } from "react";
import { KeyRound, RefreshCw, UserRound } from "lucide-react";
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
            ผูกแล้ว {linked}/{students.length} คน · ผู้ปกครองหลายคนผูกกับนักเรียนคนเดียวกันได้
          </p>
        </section>

        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#f1f2f8] text-black">
              <tr>
                <th className="px-4 py-2 font-medium">รหัส</th>
                <th className="px-4 py-2 font-medium">ชื่อ-สกุล</th>
                <th className="px-4 py-2 font-medium"><span className="inline-flex items-center gap-1.5"><KeyRound className="h-4 w-4 text-indigo-600" aria-hidden="true" />รหัสผูก LINE</span></th>
                <th className="px-4 py-2 font-medium">ผู้ปกครองที่ผูกแล้ว</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="px-4 py-3 text-black">{s.student_code}</td>
                  <td className="px-4 py-3 font-medium">{fullName(s)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <code className="rounded-md border border-indigo-100 bg-indigo-50 px-2.5 py-1 font-mono text-base font-semibold tracking-widest text-indigo-900">
                        {s.link_code}
                      </code>
                      <form action={regenerateLinkCode}>
                        <input type="hidden" name="studentId" value={s.id} />
                        <button
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-100 bg-white px-2 py-1 text-xs font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                          title="สร้างรหัสใหม่ (รหัสเดิมจะใช้ไม่ได้)"
                          aria-label={`สร้างรหัสผูก LINE ใหม่สำหรับ ${fullName(s)}`}
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />สร้างใหม่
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
                            <span className="inline-flex items-center gap-1.5 text-emerald-700"><UserRound className="h-3.5 w-3.5" aria-hidden="true" />{p.display_name ?? "ผู้ปกครอง"}</span>
                            <form action={unlinkParent}>
                              <input type="hidden" name="studentId" value={s.id} />
                              <input type="hidden" name="parentId" value={p.id} />
                              <button className="rounded-md border border-red-100 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500">ยกเลิก</button>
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
