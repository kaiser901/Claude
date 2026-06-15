"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import {
  fetchMetric,
  fetchMetricRecords,
  updateRecord,
  deleteRecord,
  type MetricRecord,
} from "@/lib/client";
import { type Granularity } from "@/lib/metrics/periods";
import { addPresetQuery } from "@/lib/metrics/add-presets";
import { formatValue, formatDate } from "@/lib/format";
import { categoryLabel, orderStatusLabel } from "@/lib/labels";
import { sentimentOf, SENTIMENT_STROKE } from "@/lib/sentiment";
import { PeriodSwitcher } from "@/components/period-switcher";
import { PageHeader } from "@/components/page-header";
import { DeltaBadge } from "@/components/delta-badge";
import { MetricChart } from "@/components/metric-chart";
import { Input, Select, Button } from "@/components/ui";

const ORDER_STATUSES = ["new", "paid", "completed", "cancelled"];
const txCatsFor = (type?: string) =>
  type === "income"
    ? ["sales", "other_income"]
    : ["cogs", "marketing", "salary", "rent", "tax", "payable", "other"];

export default function MetricDetailPage() {
  const params = useParams<{ key: string }>();
  const qc = useQueryClient();
  const [granularity, setGranularity] = useState<Granularity>("month");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["metric", params.key, granularity],
    queryFn: () => fetchMetric(params.key, granularity),
  });

  const records = useInfiniteQuery({
    queryKey: ["metric-records", params.key, granularity],
    queryFn: ({ pageParam }) => fetchMetricRecords(params.key, granularity, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => {
      const loaded = last.offset + last.records.length;
      return loaded < last.total ? loaded : undefined;
    },
  });

  const allRecords = records.data?.pages.flatMap((p) => p.records) ?? [];
  const total = records.data?.pages[0]?.total ?? 0;

  const onChanged = () => {
    qc.invalidateQueries({ queryKey: ["metric", params.key] });
    qc.invalidateQueries({ queryKey: ["metrics"] });
    records.refetch();
  };

  const metric = data?.metric;
  const sentiment = metric ? sentimentOf(metric.deltaPct, metric.higherIsBetter) : "neutral";
  const values = metric?.series.map((s) => s.value) ?? [];
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  return (
    <>
      <PageHeader title={metric?.title ?? "Метрика"} subtitle={metric?.description}>
        <PeriodSwitcher value={granularity} onChange={setGranularity} />
        <Link
          href={`/data${addPresetQuery(params.key)}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          <span className="hidden sm:inline">Добавить</span>
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          К дашборду
        </Link>

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-negative">
            Метрика не найдена
          </div>
        )}

        {isLoading && (
          <div className="h-[460px] animate-pulse rounded-2xl border border-line bg-surface" />
        )}

        {metric && (
          <div className="animate-fade-up rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[13px] font-medium text-ink-soft">Текущий период</div>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="num text-[40px] font-semibold leading-none text-ink">
                    {formatValue(metric.current, metric.unit)}
                  </span>
                  <DeltaBadge
                    deltaPct={metric.deltaPct}
                    higherIsBetter={metric.higherIsBetter}
                    size="md"
                  />
                </div>
                <div className="mt-2 text-[13px] text-ink-faint">
                  Прошлый период: {formatValue(metric.previous, metric.unit)}
                </div>
              </div>

              <div className="flex gap-6">
                <Stat label="Среднее" value={formatValue(avg, metric.unit, true)} />
                <Stat label="Максимум" value={formatValue(Math.max(...values, 0), metric.unit, true)} />
                <Stat label="Минимум" value={formatValue(Math.min(...values, 0), metric.unit, true)} />
              </div>
            </div>

            <div className="mt-7">
              <MetricChart
                series={metric.series}
                chartType={metric.chartType}
                unit={metric.unit}
                color={SENTIMENT_STROKE[sentiment === "neutral" ? "neutral" : sentiment]}
              />
            </div>
          </div>
        )}

        {metric && (
          <div className="mt-6 animate-fade-up rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-sm font-semibold text-ink">Записи за период</h2>
              {records.data && (
                <span className="text-[12px] text-ink-faint">
                  {total > allRecords.length
                    ? `Показаны ${allRecords.length} из ${total}`
                    : `Всего: ${total}`}
                </span>
              )}
            </div>

            {records.isLoading && (
              <div className="divide-y divide-line">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-6 py-3.5">
                    <div className="h-3.5 w-40 animate-pulse rounded bg-zinc-100" />
                    <div className="h-3.5 w-24 animate-pulse rounded bg-zinc-100" />
                  </div>
                ))}
              </div>
            )}

            {records.data && allRecords.length === 0 && (
              <div className="px-6 py-10 text-center">
                <p className="text-[13.5px] text-ink-soft">За этот период записей нет.</p>
                <Link
                  href={`/data${addPresetQuery(params.key)}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700 hover:text-brand-600"
                >
                  <Plus className="h-4 w-4" />
                  Добавить данные
                </Link>
              </div>
            )}

            {allRecords.length > 0 && (
              <ul className="divide-y divide-line">
                {allRecords.map((r) => (
                  <RecordRow key={r.id} record={r} onChanged={onChanged} />
                ))}
              </ul>
            )}

            {records.hasNextPage && (
              <div className="border-t border-line p-3 text-center">
                <button
                  onClick={() => records.fetchNextPage()}
                  disabled={records.isFetchingNextPage}
                  className="rounded-lg px-4 py-2 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-50"
                >
                  {records.isFetchingNextPage ? "Загрузка…" : "Показать ещё"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function RecordRow({ record, onChanged }: { record: MetricRecord; onChanged: () => void }) {
  const [mode, setMode] = useState<"view" | "edit" | "confirmDelete">("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // editable fields
  const [amount, setAmount] = useState(String(record.amount));
  const [date, setDate] = useState(record.date.slice(0, 10));
  const [category, setCategory] = useState(record.category ?? "");
  const [status, setStatus] = useState(record.status ?? "");
  const [extra, setExtra] = useState(record.note ?? record.channel ?? "");

  const sign = record.direction === "in" ? "+" : record.direction === "out" ? "−" : "";
  const color =
    record.direction === "in"
      ? "text-positive"
      : record.direction === "out"
        ? "text-negative"
        : "text-ink";

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const data: Record<string, unknown> =
        record.entity === "transaction"
          ? { amount, date, category, note: extra || null }
          : { amount, date, status, channel: extra || null };
      await updateRecord(record.entity, record.id, data);
      setMode("view");
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteRecord(record.entity, record.id);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      setMode("view");
    }
  };

  if (mode === "edit") {
    return (
      <li className="bg-canvas/60 px-6 py-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-ink-faint">Сумма, ₽</span>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="py-2 text-[13px]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-ink-faint">Дата</span>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="py-2 text-[13px]"
            />
          </label>
          {record.entity === "transaction" ? (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-ink-faint">Категория</span>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="py-2 text-[13px]"
              >
                {txCatsFor(record.type).map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </Select>
            </label>
          ) : (
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-ink-faint">Статус</span>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="py-2 text-[13px]"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {orderStatusLabel(s)}
                  </option>
                ))}
              </Select>
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-ink-faint">
              {record.entity === "transaction" ? "Комментарий" : "Канал"}
            </span>
            <Input
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              className="py-2 text-[13px]"
            />
          </label>
        </div>
        {error && <p className="mt-2 text-[12px] text-negative">{error}</p>}
        <div className="mt-3 flex items-center gap-2">
          <Button onClick={save} disabled={busy} className="px-3 py-2 text-[13px]">
            <Check className="h-4 w-4" />
            {busy ? "Сохранение…" : "Сохранить"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setMode("view")}
            disabled={busy}
            className="px-3 py-2 text-[13px]"
          >
            <X className="h-4 w-4" />
            Отмена
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-canvas">
      <div
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
          record.direction === "in"
            ? "bg-brand-50 text-brand-600"
            : record.direction === "out"
              ? "bg-red-50 text-negative"
              : "bg-zinc-100 text-ink-soft"
        }`}
      >
        {record.direction === "in" ? (
          <ArrowDownLeft className="h-4 w-4" />
        ) : record.direction === "out" ? (
          <ArrowUpRight className="h-4 w-4" />
        ) : (
          <span className="text-[11px] font-semibold">₽</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-medium text-ink">{record.title}</div>
        {record.sub && <div className="truncate text-[12px] text-ink-faint">{record.sub}</div>}
      </div>

      {mode === "confirmDelete" ? (
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-ink-soft">Удалить?</span>
          <button
            onClick={remove}
            disabled={busy}
            className="rounded-lg bg-negative px-2.5 py-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Да
          </button>
          <button
            onClick={() => setMode("view")}
            className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-semibold text-ink-soft hover:bg-canvas"
          >
            Нет
          </button>
        </div>
      ) : (
        <>
          <div className="num shrink-0 text-right text-[13.5px] font-semibold tabular-nums">
            <span className={color}>
              {sign}
              {formatValue(record.amount, "RUB")}
            </span>
            <div className="text-[11px] font-normal text-ink-faint">{formatDate(record.date)}</div>
          </div>
          <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={() => setMode("edit")}
              aria-label="Редактировать"
              className="grid h-7 w-7 place-items-center rounded-lg text-ink-faint hover:bg-zinc-100 hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setMode("confirmDelete")}
              aria-label="Удалить"
              className="grid h-7 w-7 place-items-center rounded-lg text-ink-faint hover:bg-red-50 hover:text-negative"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}
    </li>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="num mt-1 text-sm font-semibold text-ink">{value}</div>
    </div>
  );
}
