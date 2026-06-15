"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MetricResult } from "@/lib/metrics/engine";
import { formatValue } from "@/lib/format";
import { sentimentOf, SENTIMENT_STROKE } from "@/lib/sentiment";
import { Sparkline } from "@/components/sparkline";
import { DeltaBadge } from "@/components/delta-badge";

export function MetricCard({ metric, index = 0 }: { metric: MetricResult; index?: number }) {
  const sentiment = sentimentOf(metric.deltaPct, metric.higherIsBetter);

  return (
    <Link
      href={`/metrics/${metric.key}`}
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
      className="group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-line hover:shadow-lift active:translate-y-0 active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-medium text-ink-soft">{metric.title}</h3>
          <p className="num mt-2.5 text-[27px] font-semibold leading-none text-ink">
            {formatValue(metric.current, metric.unit, metric.unit === "RUB")}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <DeltaBadge deltaPct={metric.deltaPct} higherIsBetter={metric.higherIsBetter} />
          <span className="text-[11px] text-ink-faint">к прошлому</span>
        </div>
        <div className="w-[55%] max-w-[150px]">
          <Sparkline data={metric.spark} stroke={SENTIMENT_STROKE[sentiment]} />
        </div>
      </div>
    </Link>
  );
}
