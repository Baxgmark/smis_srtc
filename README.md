# SMIS SRTC — ระบบครูที่ปรึกษาเช็คชื่อ + แจ้งเตือน LINE ผู้ปกครอง

Next.js 16 (React 19, Node.js) + PostgreSQL + LINE Messaging API

## ความสามารถ

- ครูที่ปรึกษาล็อกอิน → เห็นเฉพาะห้องที่ตนเป็นที่ปรึกษา
- เช็คชื่อรายวัน 4 สถานะ: มาเรียน / มาสาย / ขาดเรียน / ลา พร้อมหมายเหตุ (แก้ย้อนหลังได้)
- บันทึกแล้ว **ส่ง LINE ส่วนตัวถึงผู้ปกครองทุกสถานะ** อัตโนมัติ
  - ส่งซ้ำเฉพาะคนที่สถานะ/หมายเหตุเปลี่ยน, ส่งไม่สำเร็จจะลองใหม่ตอนบันทึกครั้งถัดไป
  - log ทุกการส่งในตาราง `notification_log`
- ผู้ปกครองกด **ลงทะเบียน** ใน rich menu แล้วพิมพ์ **รหัสนักเรียน**
  - นักเรียน 1 คนผูกผู้ปกครองได้หลายบัญชี, ครูยกเลิกการผูกได้ (ใครทราบรหัสนักเรียนก็ลงทะเบียนได้ ควรตรวจรายชื่อผู้ปกครอง)
- ประวัติสรุป 30 วันล่าสุด

## รันด้วย Docker (แนะนำ)

```bash
cp .env.docker.example .env      # แก้ POSTGRES_PASSWORD และค่า LINE
docker compose up -d --build
docker compose exec app node scripts/seed.mjs   # (ไม่บังคับ) ข้อมูลตัวอย่าง
```

เปิด http://localhost:3000 — container `app` จะ migrate ตารางให้อัตโนมัติทุกครั้งที่เริ่ม
ข้อมูล PostgreSQL เก็บใน volume `pgdata` (ต่อจากเครื่อง host ได้ที่ `127.0.0.1:5433`)

## รันแบบ dev (ใช้ PostgreSQL ในเครื่อง)

```bash
cp .env.example .env.local       # ตั้ง DATABASE_URL
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

บัญชีครูทดสอบจาก seed: ดูใน `scripts/seed.mjs`

## ตั้งค่า LINE

1. สร้าง LINE Official Account และเปิด Messaging API ที่ <https://developers.line.biz/console/>
2. นำ **Channel secret** และ **Channel access token (long-lived)** ใส่ `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`
3. ตั้ง Webhook URL = `https://<โดเมน>/api/line/webhook` และเปิด "Use webhook"
4. ปิด Auto-reply messages ใน LINE Official Account Manager
5. ติดตั้ง rich menu: `npm run line:menu`

> ถ้าไม่ใส่ access token ระบบจะทำงานแบบ **dry-run** (พิมพ์ข้อความใน log ไม่ส่งจริง)
> ⚠️ แจ้งทุกสถานะ = ประมาณ (จำนวนนักเรียน × จำนวนผู้ปกครอง × วันเรียน) ข้อความ/เดือน — ตรวจโควตาแพ็กเกจ LINE OA ให้พอ

## โครงสร้าง

| ไฟล์ | หน้าที่ |
| --- | --- |
| `db/schema.sql` | ตารางทั้งหมด |
| `src/app/actions.ts` | Server Actions: login, บันทึกเช็คชื่อ, จัดการนักเรียน |
| `src/lib/notify.ts` | ส่งแจ้งเตือนผู้ปกครอง |
| `src/lib/line.ts` | LINE API + ตรวจลายเซ็น webhook |
| `src/app/api/line/webhook/route.ts` | รับข้อความจากผู้ปกครอง (ลงทะเบียน / "สถานะ" / ปุ่ม rich menu) |
