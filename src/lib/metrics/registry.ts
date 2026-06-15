import type { Unit } from "@/lib/format";

/**
 * Сырые агрегаты за один период. Движок наполняет их из транзакций и заказов,
 * а формулы метрик считают значения поверх них. Добавление новой метрики =
 * запись в реестр, фронтенд рендерит карточки динамически.
 */
export interface RawAggregate {
  revenue: number; // выручка от продаж (income, категория sales)
  otherIncome: number; // прочие поступления (возвраты, инвестиции и т.п.)
  cogs: number; // себестоимость (expense, категория cogs)
  expenses: number; // все денежные расходы (без «счетов к оплате»)
  ordersCount: number; // заказы без отменённых
  ordersRevenue: number; // сумма оплаченных/выполненных заказов
  totalOrders: number; // все заказы (для конверсии)
  paidOrders: number; // оплаченные + выполненные
  receivables: number; // дебиторка: заказы, ожидающие оплаты
  payables: number; // кредиторка: счета к оплате
}

export function emptyAggregate(): RawAggregate {
  return {
    revenue: 0,
    otherIncome: 0,
    cogs: 0,
    expenses: 0,
    ordersCount: 0,
    ordersRevenue: 0,
    totalOrders: 0,
    paidOrders: 0,
    receivables: 0,
    payables: 0,
  };
}

export type Domain = "finance" | "sales" | "ops";

export const DOMAIN_LABELS: Record<Domain, string> = {
  finance: "Финансы",
  sales: "Продажи и клиенты",
  ops: "Операционные",
};

export interface MetricDef {
  key: string;
  title: string;
  description: string;
  unit: Unit;
  domain: Domain;
  chartType: "line" | "bar";
  /** Для окраски дельты: true — рост хорошо, false — рост плохо, null — нейтрально. */
  higherIsBetter: boolean | null;
  /**
   * Потоковая метрика (накопительная сумма за период). Для честного сравнения
   * неполного текущего периода прошлый период масштабируется по доле прошедшего
   * времени («с начала месяца против такого же отрезка прошлого месяца»).
   * Для коэффициентов (маржа, конверсия, средний чек) — false.
   */
  prorate: boolean;
  compute: (a: RawAggregate) => number;
}

function safeDiv(n: number, d: number): number {
  return d === 0 ? 0 : n / d;
}

// Базовый набор метрик MVP (финансы, продажи, операционка).
export const METRICS: MetricDef[] = [
  // — Финансы —
  {
    key: "revenue",
    title: "Выручка",
    description: "Сумма продаж за период.",
    unit: "RUB",
    domain: "finance",
    chartType: "bar",
    higherIsBetter: true,
    prorate: true,
    compute: (a) => a.revenue,
  },
  {
    key: "gross_profit",
    title: "Валовая прибыль",
    description: "Выручка за вычетом себестоимости.",
    unit: "RUB",
    domain: "finance",
    chartType: "line",
    higherIsBetter: true,
    prorate: true,
    compute: (a) => a.revenue - a.cogs,
  },
  {
    key: "gross_margin",
    title: "Валовая маржа",
    description: "Доля валовой прибыли в выручке.",
    unit: "%",
    domain: "finance",
    chartType: "line",
    higherIsBetter: true,
    prorate: false,
    compute: (a) => safeDiv(a.revenue - a.cogs, a.revenue) * 100,
  },
  {
    key: "net_profit",
    title: "Чистая прибыль",
    description: "Выручка минус все расходы.",
    unit: "RUB",
    domain: "finance",
    chartType: "line",
    higherIsBetter: true,
    prorate: true,
    compute: (a) => a.revenue - a.expenses,
  },
  {
    key: "cash_flow",
    title: "Денежный поток",
    description: "Приток денег минус отток за период.",
    unit: "RUB",
    domain: "finance",
    chartType: "bar",
    higherIsBetter: true,
    prorate: true,
    compute: (a) => a.revenue + a.otherIncome - a.expenses,
  },
  // — Продажи и клиенты —
  {
    key: "orders_count",
    title: "Кол-во заказов",
    description: "Число оформленных заказов (без отменённых).",
    unit: "count",
    domain: "sales",
    chartType: "bar",
    higherIsBetter: true,
    prorate: true,
    compute: (a) => a.ordersCount,
  },
  {
    key: "avg_check",
    title: "Средний чек",
    description: "Средняя сумма оплаченного заказа (AOV).",
    unit: "RUB",
    domain: "sales",
    chartType: "line",
    higherIsBetter: true,
    prorate: false,
    compute: (a) => safeDiv(a.ordersRevenue, a.paidOrders),
  },
  {
    key: "conversion",
    title: "Конверсия в оплату",
    description: "Доля заказов, дошедших до оплаты.",
    unit: "%",
    domain: "sales",
    chartType: "line",
    higherIsBetter: true,
    prorate: false,
    compute: (a) => safeDiv(a.paidOrders, a.totalOrders) * 100,
  },
  // — Операционные —
  {
    key: "receivables",
    title: "Дебиторка",
    description: "Сумма заказов, ожидающих оплаты.",
    unit: "RUB",
    domain: "ops",
    chartType: "bar",
    higherIsBetter: null,
    prorate: true,
    compute: (a) => a.receivables,
  },
  {
    key: "payables",
    title: "Кредиторка",
    description: "Счета к оплате поставщикам.",
    unit: "RUB",
    domain: "ops",
    chartType: "bar",
    higherIsBetter: null,
    prorate: true,
    compute: (a) => a.payables,
  },
];

export const METRIC_MAP: Record<string, MetricDef> = Object.fromEntries(
  METRICS.map((m) => [m.key, m]),
);

export function getMetric(key: string): MetricDef | undefined {
  return METRIC_MAP[key];
}
