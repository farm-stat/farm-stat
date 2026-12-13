export const instant = false;

import Link from "next/link";
import { MetricCard } from "@/components/MetricCard";
import { ErrorNotice, EmptyState } from "@/components/Feedback";
import { RefreshButton } from "@/components/RefreshButton";
import { StatusBadge } from "@/components/StatusBadge";
import { farmApi, unwrapList, type HealthStatus, type Sensor, type Zone } from "@/lib/api";
import { formatNumber, timeAgo } from "@/lib/format";

export default async function DashboardPage() {
  let health: HealthStatus | null = null;
  let zones: Zone[] = [];
  let sensors: Sensor[] = [];
  let error: string | null = null;

  try {
    const [h, z, s] = await Promise.all([
      farmApi.health(),
      farmApi.zones({ limit: 100 }),
      farmApi.sensors({ limit: 100 }),
    ]);
    health = h;
    zones = unwrapList(z);
    sensors = unwrapList(s);
  } catch (e) {
    error = e instanceof Error ? e.message : "Lỗi không xác định";
  }

  const activeSensors = sensors.filter((s) => s.status === "ACTIVE");
  const reporting = sensors.filter((s) => s.latestReading);
  const avg = (pick: (r: NonNullable<Sensor["latestReading"]>) => number | undefined) => {
    const vals = reporting.map((s) => pick(s.latestReading!)).filter((v): v is number => typeof v === "number");
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const latestTimestamp = reporting
    .map((s) => s.latestReading!.recordedAt)
    .filter(Boolean)
    .sort()
    .at(-1);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tổng quan nông trại</h1>
          <p className="mt-1 text-sm text-slate-500">
            Đọc dữ liệu cảm biến đất thời gian thực từ Farm Digital Twin API.
          </p>
        </div>
        <RefreshButton />
      </div>

      {error ? (
        <ErrorNotice message={error} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              API {health?.status ?? "unknown"} · DB {health?.database ?? "unknown"}
            </span>
            <span>Dữ liệu mới nhất: {timeAgo(latestTimestamp)}</span>
          </div>

          <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <MetricCard label="Khu canh tác" value={String(zones.length)} />
            <MetricCard label="Cảm biến" value={String(sensors.length)} hint={`${activeSensors.length} đang hoạt động`} />
            <MetricCard label="Nhiệt độ TB" value={formatNumber(avg((r) => r.temperature))} unit="°C" />
            <MetricCard label="Độ ẩm đất TB" value={formatNumber(avg((r) => r.soilMoisture))} unit="%" />
            <MetricCard label="pH đất TB" value={formatNumber(avg((r) => r.soilPh), "", 2)} />
            <MetricCard label="EC đất TB" value={formatNumber(avg((r) => r.soilEc), "", 2)} unit="mS/cm" />
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Khu canh tác</h2>
                <Link href="/zones" className="text-sm text-emerald-700 hover:underline">
                  Xem tất cả →
                </Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {zones.slice(0, 5).map((zone) => (
                  <li key={zone._id}>
                    <Link
                      href={`/zones/${zone._id}`}
                      className="flex items-center justify-between gap-3 py-2.5 transition hover:text-emerald-700"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{zone.name}</span>
                        <span className="block text-xs text-slate-500">
                          {zone.code} · {zone.cropType ?? "Chưa rõ cây trồng"}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {zone.sensorCount ?? 0} cảm biến
                      </span>
                    </Link>
                  </li>
                ))}
                {zones.length === 0 && <EmptyState message="Chưa có khu canh tác nào." />}
              </ul>
            </div>

            <div className="card">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Lần đo gần nhất</h2>
                <Link href="/sensors" className="text-sm text-emerald-700 hover:underline">
                  Xem tất cả →
                </Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {reporting.slice(0, 5).map((sensor) => (
                  <li key={sensor._id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <Link href={`/sensors/${sensor._id}`} className="block truncate font-medium hover:text-emerald-700">
                        {sensor.name}
                      </Link>
                      <span className="block text-xs text-slate-500">
                        {sensor.code} · {timeAgo(sensor.latestReading!.recordedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs tabular-nums text-slate-600">
                      {formatNumber(sensor.latestReading!.temperature)}°C ·{" "}
                      {formatNumber(sensor.latestReading!.soilMoisture)}% · pH{" "}
                      {formatNumber(sensor.latestReading!.soilPh, "", 2)}
                    </span>
                  </li>
                ))}
                {reporting.length === 0 && <EmptyState message="Chưa có cảm biến nào gửi dữ liệu đo." />}
              </ul>
            </div>
          </section>

          <section className="card">
            <h2 className="mb-4 font-semibold">Trạng thái cảm biến</h2>
            <div className="flex flex-wrap gap-2">
              {["ACTIVE", "MAINTENANCE", "INACTIVE"].map((status) => {
                const count = sensors.filter((s) => s.status === status).length;
                return (
                  <span key={status} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <StatusBadge status={status} />
                    <span className="font-semibold tabular-nums">{count}</span>
                  </span>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

