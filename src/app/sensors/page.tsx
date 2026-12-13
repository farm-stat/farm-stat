export const instant = false;

import Link from "next/link";
import type { Metadata } from "next";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorNotice, EmptyState } from "@/components/Feedback";
import { RefreshButton } from "@/components/RefreshButton";
import { farmApi, unwrapList, type Sensor } from "@/lib/api";
import { formatNumber, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Cảm biến · Farm Monitor" };

export default async function SensorsPage() {
  let sensors: Sensor[] = [];
  let error: string | null = null;

  try {
    sensors = unwrapList(await farmApi.sensors({ limit: 100 }));
  } catch (e) {
    error = e instanceof Error ? e.message : "Lỗi không xác định";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cảm biến</h1>
          <p className="mt-1 text-sm text-slate-500">
            {sensors.length} cảm biến · chỉ số đất từ lần đo gần nhất.
          </p>
        </div>
        <RefreshButton />
      </div>

      {error ? (
        <ErrorNotice message={error} />
      ) : sensors.length === 0 ? (
        <EmptyState message="Chưa có cảm biến nào." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sensors.map((sensor) => {
            const r = sensor.latestReading;
            return (
              <Link
                key={sensor._id}
                href={`/sensors/${sensor._id}`}
                className="card group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold group-hover:text-emerald-700">{sensor.name}</h2>
                    <p className="font-mono text-xs text-slate-500">
                      {sensor.code} · {sensor.deviceModel ?? "—"}
                    </p>
                  </div>
                  <StatusBadge status={sensor.status} />
                </div>

                {r ? (
                  <>
                    <dl className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { label: "Nhiệt độ", value: formatNumber(r.temperature, "°C") },
                        { label: "Độ ẩm", value: formatNumber(r.soilMoisture, "%") },
                        { label: "pH", value: formatNumber(r.soilPh, "", 2) },
                        { label: "EC", value: formatNumber(r.soilEc, "", 2) },
                      ].map((item) => (
                        <div key={item.label} className="rounded-lg bg-slate-50 py-2">
                          <dt className="text-[10px] uppercase tracking-wide text-slate-500">{item.label}</dt>
                          <dd className="text-sm font-semibold tabular-nums">{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="text-xs text-slate-500">Đo {timeAgo(r.recordedAt)}</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">Chưa có dữ liệu đo.</p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

