import Image from "next/image";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="card grid w-full max-w-4xl overflow-hidden md:grid-cols-[.9fr_1.1fr]">
        <section className="relative flex min-h-56 flex-col items-center justify-center overflow-hidden bg-[#20266e] px-6 py-8 text-center text-white md:min-h-[30rem]">
          <div className="absolute -right-16 -top-14 h-60 w-60 rounded-full border border-white/10"/><div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full border border-white/10"/>
          <Image src="/srtc-logo.png" alt="ตราวิทยาลัยเทคนิคสุราษฎร์ธานี" width={1000} height={1000} className="relative mb-4 h-24 w-24 rounded-full  object-contain  shadow-sm sm:h-40 sm:w-40" priority />
          <p className="relative text-xs font-semibold tracking-widest text-indigo-200">SURATTHANI TECHNICAL COLLEGE</p>
          <h1 className="relative mt-2 text-xl font-bold sm:text-2xl">วิทยาลัยเทคนิคสุราษฎร์ธานี</h1>
          <p className="relative mt-2 text-sm text-indigo-100">ระบบดูแลช่วยเหลือนักเรียน</p>
        </section>
        <section className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-6">
            <p className="section-kicker">SMIS SRTC</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">เข้าสู่ระบบ</h2>
            <p className="mt-1 text-sm text-black">สำหรับครูที่ปรึกษาเพื่อจัดการข้อมูลการเข้าเรียน</p>
          </div>
          <LoginForm />
        </section>
      </div>
      </main>
    </>
  );
}
