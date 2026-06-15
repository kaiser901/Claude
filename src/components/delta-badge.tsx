"use client";

import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { formatDelta } from "@/lib/format";
import { sentimentOf } from "@/lib/sentiment";
import { cn } from "@/lib/utils";

interface Props {
  deltaPct: number | null;
  higherIsBetter: boolean | null;
  size?: "sm" | "md";
}

export function DeltaBadge({ deltaPct, higherIsBetter, size = "sm" }: Props) {
  const sentiment = sentimentOf(deltaPct, higherIsBetter);
  const up = (deltaPct ?? 0) > 0;
  const down = (deltaPct ?? 0) < 0;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full font-semibold tnum",
        size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1 text-xs",
        sentiment === "good" && "bg-brand-50 text-brand-700",
        sentiment === "bad" && "bg-red-50 text-negative",
        sentiment === "neutral" && "bg-zinc-100 text-ink-soft",
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2.6} />
      {formatDelta(deltaPct)}
    </span>
  );
}
