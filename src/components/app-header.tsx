import Link from "next/link";
import { logout } from "@/app/actions";
import type { Teacher } from "@/lib/auth";

export function AppHeader({ teacher }: { teacher: Teacher }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">📋</span>
          <span>เช็คชื่อครูที่ปรึกษา</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-slate-600 sm:inline">{teacher.full_name}</span>
          <form action={logout}>
            <button className="btn-ghost px-3 py-1.5">ออกจากระบบ</button>
          </form>
        </div>
      </div>
    </header>
  );
}

export function PageLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
      <div className="mt-4 h-64 animate-pulse rounded-xl bg-slate-200" />
    </div>
  );
}

export function ClassroomTabs({ id, active }: { id: number; active: "attendance" | "students" | "history" }) {
  const tabs = [
    { key: "attendance", label: "เช็คชื่อ", href: `/classrooms/${id}/attendance` },
    { key: "students", label: "นักเรียน & LINE ผู้ปกครอง", href: `/classrooms/${id}/students` },
    { key: "history", label: "ประวัติ", href: `/classrooms/${id}/history` },
  ] as const;
  return (
    <nav className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200 text-sm">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`whitespace-nowrap border-b-2 px-3 py-2 ${
            t.key === active
              ? "border-emerald-600 font-semibold text-emerald-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
