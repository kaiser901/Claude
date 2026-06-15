import { prisma } from "@/lib/db";
import {
  generatePeriods,
  periodKeyFor,
  type Granularity,
  type Period,
} from "@/lib/metrics/periods";
import {
  METRICS,
  getMetric,
  emptyAggregate,
  type RawAggregate,
  type MetricDef,
} from "@/lib/metrics/registry";

export interface SeriesPoint {
  key: string;
  label: string;
  value: number;
}

export interface MetricResult {
  key: string;
  title: string;
  description: string;
  unit: MetricDef["unit"];
  domain: MetricDef["domain"];
  chartType: MetricDef["chartType"];
  higherIsBetter: boolean | null;
  current: number;
  previous: number;
  deltaPct: number | null;
  spark: number[];
  series: SeriesPoint[];
}

/**
 * Считает сырые агрегаты по каждому периоду одним проходом по транзакциям
 * и заказам аккаунта. Это слой агрегации движка метрик.
 */
async function aggregateByPeriod(
  accountId: string,
  periods: Period[],
  granularity: Granularity,
): Promise<Map<string, RawAggregate>> {
  const rangeStart = periods[0].start;
  const rangeEnd = periods[periods.length - 1].end;

  const buckets = new Map<string, RawAggregate>();
  for (const p of periods) buckets.set(p.key, emptyAggregate());

  const [transactions, orders] = await Promise.all([
    prisma.transaction.findMany({
      where: { accountId, date: { gte: rangeStart, lte: rangeEnd } },
      select: { type: true, amount: true, category: true, date: true },
    }),
    prisma.order.findMany({
      where: { accountId, date: { gte: rangeStart, lte: rangeEnd } },
      select: { amount: true, status: true, date: true },
    }),
  ]);

  for (const t of transactions) {
    const agg = buckets.get(periodKeyFor(granularity, t.date));
    if (!agg) continue;
    if (t.type === "income") {
      if (t.category === "sales") agg.revenue += t.amount;
      else agg.otherIncome += t.amount;
    } else {
      // expense
      if (t.category === "payable") {
        agg.payables += t.amount; // кредиторка — обязательство, не денежный отток
      } else {
        agg.expenses += t.amount;
        if (t.category === "cogs") agg.cogs += t.amount;
      }
    }
  }

  for (const o of orders) {
    const agg = buckets.get(periodKeyFor(granularity, o.date));
    if (!agg) continue;
    if (o.status === "cancelled") {
      agg.totalOrders += 1;
      continue;
    }
    agg.totalOrders += 1;
    agg.ordersCount += 1;
    if (o.status === "paid" || o.status === "completed") {
      agg.paidOrders += 1;
      agg.ordersRevenue += o.amount;
    }
    if (o.status === "new") {
      agg.receivables += o.amount;
    }
  }

  return buckets;
}

function pctDelta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

/** Доля прошедшего времени в последнем (возможно неполном) периоде, 0..1. */
function elapsedFraction(period: Period, now = new Date()): number {
  const total = period.end.getTime() - period.start.getTime();
  if (total <= 0) return 1;
  const elapsed = now.getTime() - period.start.getTime();
  return Math.min(1, Math.max(0.0001, elapsed / total));
}

function toResult(
  metric: MetricDef,
  periods: Period[],
  buckets: Map<string, RawAggregate>,
): MetricResult {
  const series: SeriesPoint[] = periods.map((p) => ({
    key: p.key,
    label: p.label,
    value: Math.round(metric.compute(buckets.get(p.key) ?? emptyAggregate()) * 100) / 100,
  }));
  const current = series[series.length - 1]?.value ?? 0;
  const previous = series[series.length - 2]?.value ?? 0;

  // Честное сравнение неполного текущего периода: для потоковых метрик
  // масштабируем прошлый период по доле прошедшего времени.
  const fraction = periods.length ? elapsedFraction(periods[periods.length - 1]) : 1;
  const previousForDelta =
    metric.prorate && fraction < 1 ? previous * fraction : previous;

  return {
    key: metric.key,
    title: metric.title,
    description: metric.description,
    unit: metric.unit,
    domain: metric.domain,
    chartType: metric.chartType,
    higherIsBetter: metric.higherIsBetter,
    current,
    previous,
    deltaPct: pctDelta(current, previousForDelta),
    spark: series.map((s) => s.value),
    series,
  };
}

/** Все метрики для дашборда: текущее значение, дельта и спарклайн. */
export async function computeAllMetrics(
  accountId: string,
  granularity: Granularity,
  points: number,
): Promise<MetricResult[]> {
  const periods = generatePeriods(granularity, points);
  const buckets = await aggregateByPeriod(accountId, periods, granularity);
  return METRICS.map((m) => toResult(m, periods, buckets));
}

/** Детальные данные одной метрики для большого графика. */
export async function computeMetric(
  accountId: string,
  key: string,
  granularity: Granularity,
  points: number,
): Promise<MetricResult | null> {
  const metric = getMetric(key);
  if (!metric) return null;
  const periods = generatePeriods(granularity, points);
  const buckets = await aggregateByPeriod(accountId, periods, granularity);
  return toResult(metric, periods, buckets);
}
