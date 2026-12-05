import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { AppFooter } from "@/components/app-header";
import "./globals.css";

const notoThai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SMIS SRTC — ระบบเช็คชื่อครูที่ปรึกษา",
  description: "ระบบเช็คชื่อครูที่ปรึกษา วิทยาลัยเทคนิคสุราษฎร์ธานี",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${notoThai.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-black">{children}<AppFooter /></body>
    </html>
  );
}
