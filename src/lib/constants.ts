export const STATUSES = ["present", "late", "absent", "leave"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  present: "มาเรียน",
  late: "มาสาย",
  absent: "ขาดเรียน",
  leave: "ลา",
};

export const STATUS_EMOJI: Record<Status, string> = {
  present: "✅",
  late: "⏰",
  absent: "❌",
  leave: "📝",
};

export function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

/** วันที่วันนี้ตามเวลาไทย รูปแบบ YYYY-MM-DD */
export function todayBangkok(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
}

/** แสดงวันที่แบบไทย เช่น 5 ธันวาคม 2569 */
export function formatThaiDate(iso: string): string {
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}
