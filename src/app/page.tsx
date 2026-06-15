"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus, Upload, LineChart } from "lucide-react";
import { fetchMetrics } from "@/lib/client";
import { type Granularity } from "@/lib/metrics/periods";
import { DOMAIN_LABELS, type Domain } from "@/lib/metrics/registry";
import { MetricCard } from "@/components/metric-card";
import { PeriodSwitcher } from "@/components/period-switcher";
import { PageHeader } from "@/components/page-header";

const DOMAIN_ORDER: Domain[] = ["finance", "sales", "ops"];

export default function DashboardPage() {
  const [granularity, setGranularity] = useState<Granularity>("month");
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["metrics", granularity],
    queryFn: () => fetchMetrics(granularity),
  });

  return (
    <>
      <PageHeader
        title="Дашборд"
        subtitle="Ключевые метрики бизнеса в реальном времени"
      >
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
        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-negative">
            {(error as Error)?.message ?? "Не удалось загрузить метрики"}
          </div>
        )}

        {isLoading && <SkeletonGrid />}

        {data && data.metrics.every((m) => m.spark.every((v) => v === 0)) && <EmptyState />}

        {data &&
          !data.metrics.every((m) => m.spark.every((v) => v === 0)) &&
          DOMAIN_ORDER.map((domain) => {
            const items = data.metrics.filter((m) => m.domain === domain);
            if (items.length === 0) return null;
            return (
              <section key={domain} className="mb-9">
                <div className="mb-3.5 flex items-center gap-3">
                  <h2 className="text-[13px] font-semibold uppercase tracking-wide text-ink-faint">
                    {DOMAIN_LABELS[domain]}
                  </h2>
                  <div className="h-px flex-1 bg-line" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map((m, i) => (
                    <MetricCard key={m.key} metric={m} index={i} />
                  ))}
                </div>
              </section>
            );
          })}
      </div>
    </>
  );
}

function EmptyState() {
  return (
    <div className="mx-auto mt-10 max-w-lg animate-fade-up rounded-2xl border border-line bg-surface p-10 text-center shadow-card">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <LineChart className="h-6 w-6" />
      </div>
      <h2 className="mt-5 text-lg font-semibold tracking-tight text-ink">Пока нет данных</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink-soft">
        Добавьте первую транзакцию вручную или загрузите выписку — метрики и графики
        появятся сразу.
      </p>
      <div className="mt-6 flex items-center justify-center gap-2.5">
        <Link
          href="/data"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Добавить данные
        </Link>
        <Link
          href="/import"
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-[13px] font-semibold text-ink-soft transition-all duration-150 hover:bg-canvas hover:text-ink active:scale-[0.98]"
        >
          <Upload className="h-4 w-4" />
          Импорт CSV
        </Link>
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="h-[150px] animate-pulse rounded-2xl border border-line bg-surface p-5"
        >
          <div className="h-3 w-20 rounded bg-zinc-100" />
          <div className="mt-3 h-7 w-28 rounded bg-zinc-100" />
          <div className="mt-8 h-8 w-full rounded bg-zinc-50" />
        </div>
      ))}
    </div>
  );
}
