import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl">
            📋
          </div>
          <h1 className="text-xl font-semibold">ระบบเช็คชื่อครูที่ปรึกษา</h1>
          <p className="mt-1 text-sm text-slate-500">SMIS SRTC · แจ้งผู้ปกครองผ่าน LINE</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
