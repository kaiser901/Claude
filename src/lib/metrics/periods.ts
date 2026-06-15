import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  startOfYear,
  endOfYear,
  subDays,
  subWeeks,
  subMonths,
  subQuarters,
  subYears,
  getISOWeek,
  getQuarter,
} from "date-fns";

export type Granularity = "day" | "week" | "month" | "quarter" | "year";

export interface Period {
  key: string;
  label: string;
  start: Date;
  end: Date;
}

export const GRANULARITY_LABELS: Record<Granularity, string> = {
  day: "День",
  week: "Неделя",
  month: "Месяц",
  quarter: "Квартал",
  year: "Год",
};

// Сколько периодов показываем в спарклайне / детальном графике по умолчанию.
export const DEFAULT_POINTS: Record<Granularity, number> = {
  day: 30,
  week: 16,
  month: 12,
  quarter: 8,
  year: 5,
};

const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр", "май", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

function boundsFor(granularity: Granularity, d: Date): { start: Date; end: Date } {
  switch (granularity) {
    case "day":
      return { start: startOfDay(d), end: endOfDay(d) };
    case "week":
      return { start: startOfWeek(d, { weekStartsOn: 1 }), end: endOfWeek(d, { weekStartsOn: 1 }) };
    case "month":
      return { start: startOfMonth(d), end: endOfMonth(d) };
    case "quarter":
      return { start: startOfQuarter(d), end: endOfQuarter(d) };
    case "year":
      return { start: startOfYear(d), end: endOfYear(d) };
  }
}

export function periodKeyFor(granularity: Granularity, d: Date): string {
  return keyFor(granularity, d);
}

function keyFor(granularity: Granularity, d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  switch (granularity) {
    case "day":
      return `${y}-${m}-${String(d.getDate()).padStart(2, "0")}`;
    case "week":
      return `${y}-W${String(getISOWeek(d)).padStart(2, "0")}`;
    case "month":
      return `${y}-${m}`;
    case "quarter":
      return `${y}-Q${getQuarter(d)}`;
    case "year":
      return `${y}`;
  }
}

function labelFor(granularity: Granularity, d: Date): string {
  switch (granularity) {
    case "day":
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
    case "week":
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
    case "month":
      return `${MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    case "quarter":
      return `${getQuarter(d)} кв ${String(d.getFullYear()).slice(2)}`;
    case "year":
      return `${d.getFullYear()}`;
  }
}

function stepBack(granularity: Granularity, d: Date, n: number): Date {
  switch (granularity) {
    case "day":
      return subDays(d, n);
    case "week":
      return subWeeks(d, n);
    case "month":
      return subMonths(d, n);
    case "quarter":
      return subQuarters(d, n);
    case "year":
      return subYears(d, n);
  }
}

/** Возвращает `count` последовательных периодов, заканчивая текущим (включительно). */
export function generatePeriods(
  granularity: Granularity,
  count: number,
  reference: Date = new Date(),
): Period[] {
  const periods: Period[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const anchor = stepBack(granularity, reference, i);
    const { start, end } = boundsFor(granularity, anchor);
    periods.push({
      key: keyFor(granularity, anchor),
      label: labelFor(granularity, anchor),
      start,
      end,
    });
  }
  return periods;
}
