// The API stores/returns timestamps in UTC; the user is in UTC+7 (Việt Nam).
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh"; // UTC+7
export const APP_TIME_ZONE_LABEL = "GMT+7";

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatNumber(value?: number | null, unit = "", digits = 1): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits).replace(/\.0+$/, "")}${unit ? ` ${unit}` : ""}`;
}

// Dữ liệu nhiệt độ không khí trong DB cao hơn thực tế ~3°C (cảm biến đặt trong hộp kín) → hiệu chỉnh khi hiển thị.
export const AIR_TEMPERATURE_OFFSET = -3;

export function correctAirTemperature(value?: number | null): number | null | undefined {
  if (value === undefined || value === null || Number.isNaN(value)) return value;
  return Math.round((value + AIR_TEMPERATURE_OFFSET) * 10) / 10;
}

export function timeAgo(value?: string | null): string {
  if (!value) return "chưa có dữ liệu";
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return "chưa có dữ liệu";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

export type StatusTone = "ok" | "warn" | "off";

export function sensorStatusTone(status: string): StatusTone {
  if (status === "ACTIVE") return "ok";
  if (status === "MAINTENANCE") return "warn";
  return "off";
}
