"use client";

import { GRANULARITY_LABELS, type Granularity } from "@/lib/metrics/periods";
import { cn } from "@/lib/utils";

const ORDER: Granularity[] = ["day", "week", "month", "quarter", "year"];

export function PeriodSwitcher({
  value,
  onChange,
}: {
  value: Granularity;
  onChange: (g: Granularity) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-xl border border-line bg-surface p-1 shadow-card">
      {ORDER.map((g) => (
        <button
          key={g}
          onClick={() => onChange(g)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
            value === g
              ? "bg-ink text-white shadow-sm"
              : "text-ink-soft hover:bg-canvas hover:text-ink",
          )}
        >
          {GRANULARITY_LABELS[g]}
        </button>
      ))}
    </div>
  );
}
