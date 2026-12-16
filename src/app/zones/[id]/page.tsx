import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { MetricCard } from "@/components/MetricCard";
import { ErrorNotice, EmptyState } from "@/components/Feedback";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ApiRequestError, farmApi, statAvg, type Sensor, type ZoneSummary, type ZoneWithDetails } from "@/lib/api";
import { formatDateTime, formatNumber, timeAgo } from "@/lib/format";

export const instant = false;

export default async function ZoneDetailPage({ params }: PageProps<"/zones/[id]">) {
  const { id } = await params;

  let zone: ZoneWithDetails | null = null;
  let error: string | null = null;

  try {
    const detail = await farmApi.zone(id);
    zone = detail.zone;
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 404) notFound();
    error = e instanceof Error ? e.message : "Lỗi không xác định";
  }

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <Link href="/zones" className="text-sm text-emerald-700 hover:underline">
          ← Khu canh tác
        </Link>
        <ErrorNotice message={error} />
      </div>
    );
  }

  if (!zone) notFound();

  const sensors: Sensor[] = zone.sensors ?? [];
  const summary: ZoneSummary | undefined = zone.summary;
  const metric = (stat?: ZoneSummary["temperature"]) => formatNumber(statAvg(stat));

  return (
    <div className="flex flex-col gap-6">
      <Link href="/zones" className="text-sm text-emerald-700 hover:underline">
        ← Khu canh tác
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{zone.name}</h1>
            <StatusBadge status={zone.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono">{zone.code}</span>
            {zone.cropType ? ` · ${zone.cropType}` : ""}
            {zone.area ? ` · ${zone.area} m²` : ""}
          </p>
          {zone.description && <p className="mt-2 max-w-2xl text-sm text-slate-600">{zone.description}</p>}
        </div>
        <AutoRefresh />
      </div>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Cảm biến" value={`${summary?.sensorCount ?? sensors.length}`} hint={`${summary?.reportingSensorCount ?? 0} đang gửi dữ liệu`} />
        <MetricCard label="Nhiệt độ đất TB" value={metric(summary?.temperature)} unit="°C" />
        <MetricCard label="Độ ẩm đất TB" value={metric(summary?.soilMoisture)} unit="%" />
        <MetricCard label="pH TB" value={formatNumber(statAvg(summary?.soilPh), "", 2)} />
        <MetricCard label="EC TB" value={formatNumber(statAvg(summary?.soilEc), "", 2)} unit="mS/cm" />
        <MetricCard label="Đo gần nhất" value={timeAgo(summary?.lastRecordedAt)} />
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-4 font-semibold">Cảm biến trong khu</h2>
        {sensors.length === 0 ? (
          <EmptyState message="Khu này chưa có cảm biến nào." />
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-4 font-medium">Cảm biến</th>
                <th className="pb-2 pr-4 font-medium">Trạng thái</th>
                <th className="pb-2 pr-4 text-right font-medium">Nhiệt độ đất</th>
                <th className="pb-2 pr-4 text-right font-medium">Độ ẩm đất</th>
                <th className="pb-2 pr-4 text-right font-medium">pH</th>
                <th className="pb-2 pr-4 text-right font-medium">EC</th>
                <th className="pb-2 font-medium">Đo lúc (GMT+7)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sensors.map((sensor) => (
                <tr key={sensor._id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4">
                    <Link href={`/sensors/${sensor._id}`} className="font-medium hover:text-emerald-700">
                      {sensor.name}
                    </Link>
                    <span className="block font-mono text-xs text-slate-500">{sensor.code}</span>
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={sensor.status} />
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(sensor.latestReading?.temperature)}°C</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(sensor.latestReading?.soilMoisture)}%</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(sensor.latestReading?.soilPh, "", 2)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatNumber(sensor.latestReading?.soilEc, "", 2)}</td>
                  <td className="py-2.5 text-xs text-slate-500">{formatDateTime(sensor.latestReading?.recordedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
