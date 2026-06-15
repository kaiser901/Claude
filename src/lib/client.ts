import type { MetricResult } from "@/lib/metrics/engine";
import type { Granularity } from "@/lib/metrics/periods";

export type { MetricResult };

export interface MetricsResponse {
  granularity: Granularity;
  points: number;
  metrics: MetricResult[];
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? "Ошибка запроса");
  return res.json();
}

export function fetchMetrics(granularity: Granularity): Promise<MetricsResponse> {
  return getJSON(`/api/metrics?granularity=${granularity}`);
}

export function fetchMetric(
  key: string,
  granularity: Granularity,
): Promise<{ granularity: Granularity; points: number; metric: MetricResult }> {
  return getJSON(`/api/metrics/${key}?granularity=${granularity}`);
}

export interface MetricRecord {
  id: string;
  entity: "transaction" | "order";
  date: string;
  title: string;
  sub: string | null;
  amount: number;
  direction: "in" | "out" | "neutral";
  category?: string;
  type?: "income" | "expense";
  note?: string | null;
  status?: string;
  channel?: string | null;
}

export interface RecordsPage {
  records: MetricRecord[];
  total: number;
  offset: number;
  limit: number;
}

export function fetchMetricRecords(
  key: string,
  granularity: Granularity,
  offset = 0,
): Promise<RecordsPage> {
  return getJSON(`/api/metrics/${key}/records?granularity=${granularity}&offset=${offset}`);
}

async function mutate(url: string, method: "PATCH" | "DELETE", body?: unknown): Promise<void> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error((await res.json().catch(() => ({})))?.error ?? "Не удалось сохранить");
  }
}

export function updateRecord(
  entity: "transaction" | "order",
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  return mutate(`/api/${entity === "transaction" ? "transactions" : "orders"}/${id}`, "PATCH", data);
}

export function deleteRecord(entity: "transaction" | "order", id: string): Promise<void> {
  return mutate(`/api/${entity === "transaction" ? "transactions" : "orders"}/${id}`, "DELETE");
}
