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
  date: string;
  title: string;
  sub: string | null;
  amount: number;
  direction: "in" | "out" | "neutral";
}

export function fetchMetricRecords(
  key: string,
  granularity: Granularity,
): Promise<{ records: MetricRecord[]; total: number }> {
  return getJSON(`/api/metrics/${key}/records?granularity=${granularity}`);
}
