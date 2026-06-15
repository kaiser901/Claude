// Локализация под РФ: рубли, проценты, форматы дат.

const rub = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const rubCompact = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  notation: "compact",
  maximumFractionDigits: 1,
});

const num = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

export type Unit = "RUB" | "%" | "count";

export function formatValue(value: number, unit: Unit, compact = false): string {
  if (unit === "RUB") return compact ? rubCompact.format(value) : rub.format(value);
  if (unit === "%") return `${value.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
  return num.format(value);
}

export function formatDelta(pct: number | null): string {
  if (pct === null || !isFinite(pct)) return "—";
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
}

export function formatDate(date: Date | string, opts?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ru-RU", opts ?? { day: "2-digit", month: "short" });
}
