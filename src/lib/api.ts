export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://farm-digital-twin-api-production.up.railway.app";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface ApiErrorBody {
  success: false;
  code: string;
  message: string;
  data?: unknown;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Zone {
  _id: string;
  code: string;
  name: string;
  description?: string;
  area?: number;
  cropType?: string;
  location?: GeoPoint;
  status: "ACTIVE" | "INACTIVE" | string;
  sensorCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Reading {
  _id?: string;
  sensorId?: string;
  zoneId?: string;
  temperature?: number;
  soilMoisture?: number;
  soilPh?: number;
  soilEc?: number;
  lightIntensity?: number;
  airTemperature?: number;
  airHumidity?: number;
  co2?: number;
  recordedAt: string;
  createdAt?: string;
}

export interface Sensor {
  _id: string;
  code: string;
  name: string;
  zoneId: string;
  deviceModel?: string;
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE" | string;
  position?: { x: number; y: number; z: number };
  installedAt?: string;
  latestReading?: Reading;
  createdAt?: string;
  updatedAt?: string;
}

export interface StatRange {
  avg: number;
  min: number;
  max: number;
}

/**
 * The zone summary comes in two shapes:
 * - `/api/v1/zones/{id}` nests `{ zone: { sensors, summary } }` with StatRange | null metrics
 * - `/api/v1/zones/{id}/summary` returns a flat `{ summary: { temperature: number | null } }`
 */
export interface ZoneSummary {
  sensorCount: number;
  reportingSensorCount: number;
  temperature: StatRange | number | null;
  soilMoisture: StatRange | number | null;
  soilPh: StatRange | number | null;
  soilEc: StatRange | number | null;
  lightIntensity: StatRange | number | null;
  airTemperature: StatRange | number | null;
  airHumidity: StatRange | number | null;
  co2: StatRange | number | null;
  lastRecordedAt: string | null;
}

export interface ZoneDetail {
  zone: ZoneWithDetails;
}

export type ZoneWithDetails = Zone & { sensors?: Sensor[]; summary?: ZoneSummary };

export function statAvg(stat?: StatRange | number | null): number | null {
  if (stat === null || stat === undefined) return null;
  return typeof stat === "number" ? stat : stat.avg;
}

export interface HealthStatus {
  status: string;
  database: string;
  uptime: number;
}

export class ApiRequestError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
  }
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(path, API_BASE_URL);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function request<T>(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const res = await fetch(buildUrl(path, query), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | ApiErrorBody | null;

  if (!res.ok || !body || body.success === false) {
    const err = body as ApiErrorBody | null;
    throw new ApiRequestError(
      err?.message ?? `Request failed with status ${res.status}`,
      err?.code ?? "HTTP_ERROR",
      res.status,
    );
  }

  return body.data;
}

export const farmApi = {
  health: () => request<HealthStatus>("/health"),

  zones: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    request<Paginated<Zone>>("/api/v1/zones", params),

  zone: (id: string) => request<ZoneDetail>(`/api/v1/zones/${id}`),

  zoneSummary: (id: string) =>
    request<{ summary: ZoneSummary }>(`/api/v1/zones/${id}/summary`).then((d) => d.summary),

  zoneSensors: (id: string) => request<Paginated<Sensor>>(`/api/v1/zones/${id}/sensors`),

  sensors: (params?: { zoneId?: string; status?: string; search?: string; page?: number; limit?: number }) =>
    request<Paginated<Sensor>>("/api/v1/sensors", params),

  sensor: (id: string) => request<Sensor>(`/api/v1/sensors/${id}`),

  sensorReadings: (
    id: string,
    params?: { from?: string; to?: string; limit?: number; page?: number },
  ) => request<{ items: Reading[]; count: number }>(`/api/v1/sensors/${id}/readings`, params),
};

export function unwrapList<T>(data: Paginated<T> | T[]): T[] {
  return Array.isArray(data) ? data : (data?.items ?? []);
}
