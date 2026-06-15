import { prisma } from "@/lib/db";
import { generatePeriods, type Granularity } from "@/lib/metrics/periods";
import { getMetric } from "@/lib/metrics/registry";
import { categoryLabel, orderStatusLabel } from "@/lib/labels";

export interface MetricRecord {
  id: string;
  entity: "transaction" | "order";
  date: string;
  title: string; // категория или статус
  sub: string | null; // комментарий / канал
  amount: number;
  direction: "in" | "out" | "neutral";
  // Сырые поля для inline-редактирования
  category?: string;
  type?: "income" | "expense";
  note?: string | null;
  status?: string;
  channel?: string | null;
}

/** Источник данных метрики: что показывать в таблице «Записи за период». */
type Source =
  | { entity: "transaction"; categories?: string[]; type?: "income" | "expense" }
  | { entity: "order"; statuses?: string[] };

const SOURCES: Record<string, Source> = {
  revenue: { entity: "transaction", type: "income", categories: ["sales"] },
  gross_profit: { entity: "transaction", categories: ["sales", "cogs"] },
  gross_margin: { entity: "transaction", categories: ["sales", "cogs"] },
  net_profit: { entity: "transaction" },
  cash_flow: { entity: "transaction" },
  orders_count: { entity: "order", statuses: ["new", "paid", "completed"] },
  avg_check: { entity: "order", statuses: ["paid", "completed"] },
  conversion: { entity: "order" },
  receivables: { entity: "order", statuses: ["new"] },
  payables: { entity: "transaction", categories: ["payable"] },
};

export interface RecordsResult {
  records: MetricRecord[];
  total: number;
  offset: number;
  limit: number;
}

export async function getMetricRecords(
  accountId: string,
  key: string,
  granularity: Granularity,
  points: number,
  offset = 0,
  limit = 12,
): Promise<RecordsResult | null> {
  if (!getMetric(key)) return null;
  const source = SOURCES[key];
  if (!source) return { records: [], total: 0, offset, limit };

  const periods = generatePeriods(granularity, points);
  const gte = periods[0].start;
  const lte = periods[periods.length - 1].end;

  if (source.entity === "transaction") {
    const where = {
      accountId,
      date: { gte, lte },
      ...(source.type ? { type: source.type } : {}),
      ...(source.categories ? { category: { in: source.categories } } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.transaction.findMany({ where, orderBy: { date: "desc" }, skip: offset, take: limit }),
      prisma.transaction.count({ where }),
    ]);
    return {
      total,
      offset,
      limit,
      records: rows.map((t) => ({
        id: t.id,
        entity: "transaction" as const,
        date: t.date.toISOString(),
        title: categoryLabel(t.category),
        sub: t.note,
        amount: t.amount,
        direction: t.type === "income" ? ("in" as const) : ("out" as const),
        category: t.category,
        type: t.type as "income" | "expense",
        note: t.note,
      })),
    };
  }

  const where = {
    accountId,
    date: { gte, lte },
    ...(source.statuses ? { status: { in: source.statuses } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { date: "desc" }, skip: offset, take: limit }),
    prisma.order.count({ where }),
  ]);
  return {
    total,
    offset,
    limit,
    records: rows.map((o) => ({
      id: o.id,
      entity: "order" as const,
      date: o.date.toISOString(),
      title: orderStatusLabel(o.status),
      sub: o.channel,
      amount: o.amount,
      direction: "neutral" as const,
      status: o.status,
      channel: o.channel,
    })),
  };
}
