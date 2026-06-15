"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { fetchMetric, fetchMetricRecords, type MetricRecord } from "@/lib/client";
import { type Granularity } from "@/lib/metrics/periods";
import { formatValue, formatDate } from "@/lib/format";
import { sentimentOf, SENTIMENT_STROKE } from "@/lib/sentiment";
import { PeriodSwitcher } from "@/components/period-switcher";
import { PageHeader } from "@/components/page-header";
import { DeltaBadge } from "@/components/delta-badge";
import { MetricChart } from "@/components/metric-chart";

export default function MetricDetailPage() {
  const params = useParams<{ key: string }>();
  const [granularity, setGranularity] = useState<Granularity>("month");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["metric", params.key, granularity],
    queryFn: () => fetchMetric(params.key, granularity),
  });

  const records = useQuery({
    queryKey: ["metric-records", params.key, granularity],
    queryFn: () => fetchMetricRecords(params.key, granularity),
  });

  const metric = data?.metric;
  const sentiment = metric ? sentimentOf(metric.deltaPct, metric.higherIsBetter) : "neutral";
  const values = metric?.series.map((s) => s.value) ?? [];
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  return (
    <>
      <PageHeader title={metric?.title ?? "Метрика"} subtitle={metric?.description}>
        <PeriodSwitcher value={granularity} onChange={setGranularity} />
        <Link
          href="/data"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          <span className="hidden sm:inline">Добавить</span>
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          К дашборду
        </Link>

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-negative">
            Метрика не найдена
          </div>
        )}

        {isLoading && (
          <div className="h-[460px] animate-pulse rounded-2xl border border-line bg-surface" />
        )}

        {metric && (
          <div className="animate-fade-up rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[13px] font-medium text-ink-soft">Текущий период</div>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="num text-[40px] font-semibold leading-none text-ink">
                    {formatValue(metric.current, metric.unit)}
                  </span>
                  <DeltaBadge
                    deltaPct={metric.deltaPct}
                    higherIsBetter={metric.higherIsBetter}
                    size="md"
                  />
                </div>
                <div className="mt-2 text-[13px] text-ink-faint">
                  Прошлый период: {formatValue(metric.previous, metric.unit)}
                </div>
              </div>

              <div className="flex gap-6">
                <Stat label="Среднее" value={formatValue(avg, metric.unit, true)} />
                <Stat label="Максимум" value={formatValue(Math.max(...values, 0), metric.unit, true)} />
                <Stat label="Минимум" value={formatValue(Math.min(...values, 0), metric.unit, true)} />
              </div>
            </div>

            <div className="mt-7">
              <MetricChart
                series={metric.series}
                chartType={metric.chartType}
                unit={metric.unit}
                color={SENTIMENT_STROKE[sentiment === "neutral" ? "neutral" : sentiment]}
              />
            </div>
          </div>
        )}

        {metric && (
          <div className="mt-6 animate-fade-up rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-sm font-semibold text-ink">Записи за период</h2>
              {records.data && (
                <span className="text-[12px] text-ink-faint">
                  {records.data.total > records.data.records.length
                    ? `Показаны ${records.data.records.length} из ${records.data.total}`
                    : `Всего: ${records.data.total}`}
                </span>
              )}
            </div>

            {records.isLoading && (
              <div className="divide-y divide-line">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-6 py-3.5">
                    <div className="h-3.5 w-40 animate-pulse rounded bg-zinc-100" />
                    <div className="h-3.5 w-24 animate-pulse rounded bg-zinc-100" />
                  </div>
                ))}
              </div>
            )}

            {records.data && records.data.records.length === 0 && (
              <div className="px-6 py-10 text-center">
                <p className="text-[13.5px] text-ink-soft">За этот период записей нет.</p>
                <Link
                  href="/data"
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700 hover:text-brand-600"
                >
                  <Plus className="h-4 w-4" />
                  Добавить данные
                </Link>
              </div>
            )}

            {records.data && records.data.records.length > 0 && (
              <ul className="divide-y divide-line">
                {records.data.records.map((r) => (
                  <RecordRow key={r.id} record={r} />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function RecordRow({ record }: { record: MetricRecord }) {
  const sign = record.direction === "in" ? "+" : record.direction === "out" ? "−" : "";
  const color =
    record.direction === "in"
      ? "text-positive"
      : record.direction === "out"
        ? "text-negative"
        : "text-ink";

  return (
    <li className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-canvas">
      <div
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
          record.direction === "in"
            ? "bg-brand-50 text-brand-600"
            : record.direction === "out"
              ? "bg-red-50 text-negative"
              : "bg-zinc-100 text-ink-soft"
        }`}
      >
        {record.direction === "in" ? (
          <ArrowDownLeft className="h-4 w-4" />
        ) : record.direction === "out" ? (
          <ArrowUpRight className="h-4 w-4" />
        ) : (
          <span className="text-[11px] font-semibold">₽</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-medium text-ink">{record.title}</div>
        {record.sub && <div className="truncate text-[12px] text-ink-faint">{record.sub}</div>}
      </div>
      <div className="num shrink-0 text-right text-[13.5px] font-semibold tabular-nums">
        <span className={color}>
          {sign}
          {formatValue(record.amount, "RUB")}
        </span>
        <div className="text-[11px] font-normal text-ink-faint">{formatDate(record.date)}</div>
      </div>
    </li>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="num mt-1 text-sm font-semibold text-ink">{value}</div>
    </div>
  );
}
