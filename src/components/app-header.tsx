import Image from "next/image";
import Link from "next/link";
import { logout } from "@/app/actions";
import type { Teacher } from "@/lib/auth";

export function AppHeader({ teacher }: { teacher: Teacher }) {
  return (
    <>
      <header className="app-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:py-4">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <Image src="/srtc-logo.png" alt="ตราวิทยาลัยเทคนิคสุราษฎร์ธานี" width={1000} height={1000} className="h-12 w-12 shrink-0 rounded-full bg-white object-contain sm:h-[60px] sm:w-[60px]" priority />
            <span className="min-w-0"><span className="block truncate text-base font-bold text-black sm:text-lg">วิทยาลัยเทคนิคสุราษฎร์ธานี</span><span className="mt-0.5 block text-xs text-black sm:text-sm">ระบบเช็คชื่อครูที่ปรึกษา</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <span className="hidden text-black md:inline">{teacher.full_name}</span>
            <form action={logout}><button className="btn-ghost px-3 py-1.5">ออกจากระบบ</button></form>
          </div>
        </div>
      </header>
    </>
  );
}

export function AppFooter() {
  return <footer className="app-footer"><div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"><span>วิทยาลัยเทคนิคสุราษฎร์ธานี</span><span>ระบบเช็คชื่อครูที่ปรึกษา · งานกิจการนักเรียน</span></div></footer>;
}

export function PageLoading() {
  return <div className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6"><div className="h-8 w-48 animate-pulse rounded bg-slate-200" /><div className="mt-5 h-64 animate-pulse rounded-2xl bg-slate-200" /></div>;
}

export function ClassroomTabs({ id, active }: { id: number; active: "attendance" | "students" | "history" }) {
  const tabs = [
    { key: "attendance", label: "เช็คชื่อประจำวัน", href: `/classrooms/${id}/attendance` },
    { key: "students", label: "ข้อมูลนักเรียนและผู้ปกครอง", href: `/classrooms/${id}/students` },
    { key: "history", label: "ประวัติการเช็คชื่อ", href: `/classrooms/${id}/history` },
  ] as const;
  return <nav className="classroom-tabs" aria-label="เมนูห้องเรียน">{tabs.map((t) => <Link key={t.key} href={t.href} aria-current={t.key === active ? "page" : undefined} className={`classroom-tab ${t.key === active ? "classroom-tab-active" : ""}`}>{t.label}</Link>)}</nav>;
}
