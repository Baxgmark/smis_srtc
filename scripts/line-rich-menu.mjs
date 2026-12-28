// ติดตั้ง rich menu ให้ LINE OA เป็นเมนูเริ่มต้นของทุกคน (รันซ้ำได้ เมนูเดิมชื่อเดียวกันจะถูกแทนที่)
// ใช้: npm run line:menu
// แก้รูป: แก้ assets/line-rich-menu.svg แล้วแปลงเป็น PNG ขนาด 2500x843 ไม่เกิน 1 MB
import { readFile } from "node:fs/promises";

const NAME = "smis-srtc-parent";
const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
if (!token) throw new Error("LINE_CHANNEL_ACCESS_TOKEN is not set");

async function line(method, path, { host = "api.line.me", type = "application/json", body } = {}) {
  const res = await fetch(`https://${host}/v2/bot${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && { "Content-Type": type }) },
    body,
  });
  if (!res.ok) throw new Error(`LINE ${method} ${path} ${res.status}: ${await res.text()}`);
  return res.json();
}

// data ของแต่ละปุ่มรับที่ src/app/api/line/webhook/route.ts
const menu = {
  size: { width: 2500, height: 843 },
  selected: true,
  name: NAME,
  chatBarText: "เมนูผู้ปกครอง",
  areas: [
    {
      bounds: { x: 0, y: 0, width: 1250, height: 843 },
      action: {
        type: "postback",
        label: "ลงทะเบียน",
        data: "register",
        displayText: "ลงทะเบียน",
        inputOption: "openKeyboard",
      },
    },
    {
      bounds: { x: 1250, y: 0, width: 1250, height: 843 },
      action: {
        type: "postback",
        label: "นักเรียนของฉัน",
        data: "status",
        displayText: "นักเรียนของฉัน",
      },
    },
  ],
};

const image = await readFile(new URL("../assets/line-rich-menu.png", import.meta.url));
const { richmenus: existing } = await line("GET", "/richmenu/list");

const { richMenuId } = await line("POST", "/richmenu", { body: JSON.stringify(menu) });
try {
  await line("POST", `/richmenu/${richMenuId}/content`, {
    host: "api-data.line.me",
    type: "image/png",
    body: image,
  });
  await line("POST", `/user/all/richmenu/${richMenuId}`);
} catch (e) {
  await line("DELETE", `/richmenu/${richMenuId}`).catch(() => {});
  throw e;
}

// ลบเมนูเก่าหลังเมนูใหม่ใช้งานได้แล้วเท่านั้น
for (const old of existing.filter((m) => m.name === NAME)) {
  await line("DELETE", `/richmenu/${old.richMenuId}`);
}
console.log(`✓ ติดตั้ง rich menu เรียบร้อย (${richMenuId})`);
