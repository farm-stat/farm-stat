import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { MetricCard } from "@/components/MetricCard";
import { Sparkline } from "@/components/Sparkline";
import { ErrorNotice, EmptyState } from "@/components/Feedback";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ApiRequestError, farmApi, type Reading, type Sensor } from "@/lib/api";
import { correctAirTemperature, formatDateTime, formatNumber } from "@/lib/format";

export const instant = false;

export default async function SensorDetailPage({ params }: PageProps<"/sensors/[id]">) {
  const { id } = await params;

  let sensor: Sensor | null = null;
  let readings: Reading[] = [];
  let error: string | null = null;

  try {
    const [s, r] = await Promise.all([farmApi.sensor(id), farmApi.sensorReadings(id, { limit: 50 })]);
    sensor = s;
    readings = r.items ?? [];
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 404) notFound();
    error = e instanceof Error ? e.message : "Lỗi không xác định";
  }

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <Link href="/sensors" className="text-sm text-emerald-700 hover:underline">
          ← Cảm biến
        </Link>
        <ErrorNotice message={error} />
      </div>
    );
  }

  if (!sensor) notFound();

  // API returns newest first; reverse for chronological charts.
  const chrono = [...readings].reverse();
  const series = (pick: (r: Reading) => number | undefined) =>
    chrono.map((r) => pick(r)).filter((v): v is number => typeof v === "number");

  const latest = readings[0] ?? sensor.latestReading;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/sensors" className="text-sm text-emerald-700 hover:underline">
        ← Cảm biến
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{sensor.name}</h1>
            <StatusBadge status={sensor.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono">{sensor.code}</span> · {sensor.deviceModel ?? "—"} ·{" "}
            <Link href={`/zones/${sensor.zoneId}`} className="text-emerald-700 hover:underline">
              xem khu canh tác
            </Link>
          </p>
        </div>
        <AutoRefresh />
      </div>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-8">
        <MetricCard label="Nhiệt độ đất" value={formatNumber(latest?.temperature)} unit="°C" />
        <MetricCard label="Độ ẩm đất" value={formatNumber(latest?.soilMoisture)} unit="%" />
        <MetricCard label="pH đất" value={formatNumber(latest?.soilPh, "", 2)} />
        <MetricCard label="EC đất" value={formatNumber(latest?.soilEc, "", 2)} />
        <MetricCard label="Ánh sáng" value={formatNumber(latest?.lightIntensity, "", 0)} unit="lux" />
        <MetricCard label="Nhiệt độ không khí" value={formatNumber(correctAirTemperature(latest?.airTemperature))} unit="°C" />
        <MetricCard label="Độ ẩm không khí" value={formatNumber(latest?.airHumidity)} unit="%" />
        <MetricCard label="CO₂" value={formatNumber(latest?.co2, "", 0)} unit="ppm" />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {[
          { title: "Nhiệt độ đất", pick: (r: Reading) => r.temperature, unit: "°C", color: "#e11d48" },
          { title: "Độ ẩm đất", pick: (r: Reading) => r.soilMoisture, unit: "%", color: "#0284c7" },
          { title: "pH đất", pick: (r: Reading) => r.soilPh, unit: "", color: "#7c3aed" },
          { title: "EC đất", pick: (r: Reading) => r.soilEc, unit: "mS/cm", color: "#059669" },
        ].map((chart) => {
          const values = series(chart.pick);
          return (
            <div key={chart.title} className="card">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold">{chart.title}</h2>
                <span className="text-xs text-slate-500">
                  {values.length ? `${formatNumber(values.at(-1), chart.unit)} (mới nhất)` : "—"}
                </span>
              </div>
              <Sparkline values={values} color={chart.color} />
            </div>
          );
        })}
      </section>

      <section className="card overflow-x-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Lịch sử đo</h2>
          <span className="text-xs text-slate-500">{readings.length} bản ghi gần nhất</span>
        </div>
        {readings.length === 0 ? (
          <EmptyState message="Cảm biến này chưa có lần đo nào." />
        ) : (
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-4 font-medium">Thời điểm (GMT+7)</th>
                <th className="pb-2 pr-4 text-right font-medium">Nhiệt độ đất</th>
                <th className="pb-2 pr-4 text-right font-medium">Độ ẩm đất</th>
                <th className="pb-2 pr-4 text-right font-medium">pH</th>
                <th className="pb-2 pr-4 text-right font-medium">EC</th>
                <th className="pb-2 pr-4 text-right font-medium">Ánh sáng</th>
                <th className="pb-2 text-right font-medium">CO₂</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {readings.map((r, i) => (
                <tr key={r._id ?? `${r.recordedAt}-${i}`} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 text-slate-600">{formatDateTime(r.recordedAt)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(r.temperature, "°C")}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(r.soilMoisture, "%")}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(r.soilPh, "", 2)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(r.soilEc, "", 2)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(r.lightIntensity, "", 0)}</td>
                  <td className="py-2.5 text-right tabular-nums">{formatNumber(r.co2, "", 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
