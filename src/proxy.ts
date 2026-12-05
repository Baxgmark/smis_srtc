import { NextResponse, type NextRequest } from "next/server";

// ตรวจแบบเบื้องต้น: ไม่มี cookie session → ไปหน้า login
// (ตรวจ session จริงกับฐานข้อมูลอีกครั้งในหน้า/แอ็กชัน)
export function proxy(request: NextRequest) {
  if (!request.cookies.has("smis_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/classrooms/:path*"],
};
