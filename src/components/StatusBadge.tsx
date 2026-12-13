import { sensorStatusTone } from "@/lib/format";

const toneClasses = {
  ok: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  warn: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  off: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
} as const;

const labels: Record<string, string> = {
  ACTIVE: "Hoạt động",
  INACTIVE: "Ngưng",
  MAINTENANCE: "Bảo trì",
};

export function StatusBadge({ status }: { status: string }) {
  const tone = sensorStatusTone(status);
  return (
    <span className={`badge ${toneClasses[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status] ?? status}
    </span>
  );
}
