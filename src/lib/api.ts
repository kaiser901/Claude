import { z } from "zod";
import type { Granularity } from "@/lib/metrics/periods";
import { DEFAULT_POINTS } from "@/lib/metrics/periods";

const granularitySchema = z.enum(["day", "week", "month", "quarter", "year"]);

export function parseQuery(req: Request): { granularity: Granularity; points: number } {
  const url = new URL(req.url);
  const granularity = granularitySchema.catch("month").parse(url.searchParams.get("granularity"));
  const pointsParam = Number(url.searchParams.get("points"));
  const points =
    Number.isFinite(pointsParam) && pointsParam > 1 && pointsParam <= 120
      ? Math.floor(pointsParam)
      : DEFAULT_POINTS[granularity];
  return { granularity, points };
}
