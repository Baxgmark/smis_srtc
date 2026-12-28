import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.line.me/v2/bot";

export type PostbackAction = { type: "postback"; label: string; data: string; displayText: string };

export type LineMessage = {
  type: "text";
  text: string;
  quickReply?: { items: { type: "action"; action: PostbackAction }[] };
};

function token() {
  return process.env.LINE_CHANNEL_ACCESS_TOKEN || "";
}

/** ยังไม่ได้ตั้ง token → ทำงานแบบ dry-run (log อย่างเดียว) */
export function isLineConfigured() {
  return token().length > 0;
}

export function verifySignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let given: Buffer;
  try {
    given = Buffer.from(signature, "base64");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function callLine(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`LINE ${path} ${res.status}: ${text.slice(0, 300)}`);
  }
}

export type PushResult = "sent" | "dry_run";

export async function pushMessage(to: string, messages: LineMessage[]): Promise<PushResult> {
  if (!isLineConfigured()) {
    console.log(`[LINE dry-run] push to ${to}:\n${messages.map((m) => m.text).join("\n")}`);
    return "dry_run";
  }
  await callLine("/message/push", { to, messages });
  return "sent";
}

export async function replyMessage(replyToken: string, messages: LineMessage[]) {
  if (!isLineConfigured()) {
    console.log(`[LINE dry-run] reply:\n${messages.map((m) => m.text).join("\n")}`);
    return;
  }
  await callLine("/message/reply", { replyToken, messages });
}

export async function getProfileName(userId: string): Promise<string | null> {
  if (!isLineConfigured()) return null;
  const res = await fetch(`${API}/profile/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${token()}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { displayName?: string };
  return data.displayName ?? null;
}
