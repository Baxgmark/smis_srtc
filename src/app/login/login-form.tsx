"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">ชื่อผู้ใช้</span>
        <input name="username" className="input" autoComplete="username" required />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">รหัสผ่าน</span>
        <input
          name="password"
          type="password"
          className="input"
          autoComplete="current-password"
          required
        />
      </label>
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
