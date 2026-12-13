export const instant = false;

import Link from "next/link";
import type { Metadata } from "next";
import { StatusBadge } from "@/components/StatusBadge";
import { ErrorNotice, EmptyState } from "@/components/Feedback";
import { RefreshButton } from "@/components/RefreshButton";
import { farmApi, unwrapList, type Zone } from "@/lib/api";

export const metadata: Metadata = { title: "Khu canh tác · Farm Monitor" };

export default async function ZonesPage() {
  let zones: Zone[] = [];
  let error: string | null = null;

  try {
    zones = unwrapList(await farmApi.zones({ limit: 100 }));
  } catch (e) {
    error = e instanceof Error ? e.message : "Lỗi không xác định";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Khu canh tác</h1>
          <p className="mt-1 text-sm text-slate-500">Danh sách các khu vực trồng trọt và cảm biến thuộc khu.</p>
        </div>
        <RefreshButton />
      </div>

      {error ? (
        <ErrorNotice message={error} />
      ) : zones.length === 0 ? (
        <EmptyState message="Chưa có khu canh tác nào." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {zones.map((zone) => (
            <Link
              key={zone._id}
              href={`/zones/${zone._id}`}
              className="card group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold group-hover:text-emerald-700">{zone.name}</h2>
                  <p className="font-mono text-xs text-slate-500">{zone.code}</p>
                </div>
                <StatusBadge status={zone.status} />
              </div>
              {zone.description && <p className="line-clamp-2 text-sm text-slate-600">{zone.description}</p>}
              <dl className="mt-auto grid grid-cols-3 gap-2 text-xs text-slate-500">
                <div>
                  <dt>Cây trồng</dt>
                  <dd className="truncate font-medium text-slate-800">{zone.cropType ?? "—"}</dd>
                </div>
                <div>
                  <dt>Diện tích</dt>
                  <dd className="font-medium text-slate-800">{zone.area ? `${zone.area} m²` : "—"}</dd>
                </div>
                <div>
                  <dt>Cảm biến</dt>
                  <dd className="font-medium text-slate-800">{zone.sensorCount ?? 0}</dd>
                </div>
              </dl>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

