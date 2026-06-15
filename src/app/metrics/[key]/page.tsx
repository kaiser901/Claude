"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { fetchMetric } from "@/lib/client";
import { type Granularity } from "@/lib/metrics/periods";
import { formatValue } from "@/lib/format";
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

  const metric = data?.metric;
  const sentiment = metric ? sentimentOf(metric.deltaPct, metric.higherIsBetter) : "neutral";
  const values = metric?.series.map((s) => s.value) ?? [];
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  return (
    <>
      <PageHeader title={metric?.title ?? "Метрика"} subtitle={metric?.description}>
        <PeriodSwitcher value={granularity} onChange={setGranularity} />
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
                  <span className="text-[38px] font-semibold leading-none tracking-tight text-ink tnum">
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
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="mt-1 text-sm font-semibold text-ink tnum">{value}</div>
    </div>
  );
}
