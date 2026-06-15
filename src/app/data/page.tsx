"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Field, Input, Select, Button, Segmented } from "@/components/ui";

const today = () => new Date().toISOString().slice(0, 10);

const INCOME_CATS = [
  { value: "sales", label: "Продажи" },
  { value: "other_income", label: "Прочий доход" },
];
const EXPENSE_CATS = [
  { value: "cogs", label: "Себестоимость" },
  { value: "marketing", label: "Реклама" },
  { value: "salary", label: "Зарплата" },
  { value: "rent", label: "Аренда" },
  { value: "tax", label: "Налоги" },
  { value: "payable", label: "Счёт к оплате (кредиторка)" },
  { value: "other", label: "Прочее" },
];

const txSchema = z.object({
  amount: z.coerce.number().positive("Введите сумму больше нуля"),
  category: z.string().min(1),
  date: z.string().min(1),
  note: z.string().optional(),
});
type TxForm = z.infer<typeof txSchema>;

const orderSchema = z.object({
  amount: z.coerce.number().positive("Введите сумму больше нуля"),
  status: z.enum(["new", "paid", "completed", "cancelled"]),
  channel: z.string().optional(),
  date: z.string().min(1),
});
type OrderForm = z.infer<typeof orderSchema>;

export default function DataEntryPage() {
  return (
    <Suspense fallback={null}>
      <DataEntryInner />
    </Suspense>
  );
}

function DataEntryInner() {
  const sp = useSearchParams();
  const paramTab = sp.get("tab") === "order" ? "order" : "transaction";
  const [tab, setTab] = useState<"transaction" | "order">(paramTab);

  const initialType = sp.get("type") === "expense" ? "expense" : "income";
  const initialCategory = sp.get("category") ?? undefined;
  const initialStatus = sp.get("status") ?? undefined;

  return (
    <>
      <PageHeader title="Ввод данных" subtitle="Добавьте транзакцию или заказ — метрики пересчитаются сразу" />
      <div className="mx-auto max-w-2xl px-5 py-7 sm:px-8">
        <div className="mb-6">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "transaction", label: "Транзакция" },
              { value: "order", label: "Заказ" },
            ]}
          />
        </div>
        <div className="animate-fade-up rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
          {tab === "transaction" ? (
            <TransactionForm initialType={initialType} initialCategory={initialCategory} />
          ) : (
            <OrderForm initialStatus={initialStatus} />
          )}
        </div>
      </div>
    </>
  );
}

function useSubmitSuccess() {
  const qc = useQueryClient();
  const [done, setDone] = useState<string | null>(null);
  const flash = (msg: string) => {
    qc.invalidateQueries({ queryKey: ["metrics"] });
    qc.invalidateQueries({ queryKey: ["metric"] });
    setDone(msg);
    setTimeout(() => setDone(null), 3500);
  };
  return { done, flash };
}

function SuccessBanner({ text }: { text: string }) {
  return (
    <div className="mb-5 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">
      <CheckCircle2 className="h-4 w-4" />
      {text}
    </div>
  );
}

function TransactionForm({
  initialType = "income",
  initialCategory,
}: {
  initialType?: "income" | "expense";
  initialCategory?: string;
}) {
  const [type, setType] = useState<"income" | "expense">(initialType);
  const { done, flash } = useSubmitSuccess();
  const cats = type === "income" ? INCOME_CATS : EXPENSE_CATS;
  const defaultCategory =
    initialCategory && cats.some((c) => c.value === initialCategory)
      ? initialCategory
      : cats[0].value;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TxForm>({
    resolver: zodResolver(txSchema),
    defaultValues: { date: today(), category: defaultCategory },
  });

  const onSubmit = async (values: TxForm) => {
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, type }),
    });
    if (res.ok) {
      flash("Транзакция добавлена");
      reset({ date: today(), category: cats[0].value, amount: undefined, note: "" });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {done && <SuccessBanner text={done} />}

      <Field label="Тип операции">
        <Segmented
          value={type}
          onChange={(v) => {
            setType(v);
            setValue("category", (v === "income" ? INCOME_CATS : EXPENSE_CATS)[0].value);
          }}
          options={[
            { value: "income", label: "Доход" },
            { value: "expense", label: "Расход" },
          ]}
        />
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Сумма, ₽" error={errors.amount?.message}>
          <Input type="number" step="0.01" placeholder="0" {...register("amount")} />
        </Field>
        <Field label="Дата" error={errors.date?.message}>
          <Input type="date" {...register("date")} />
        </Field>
      </div>

      <Field label="Категория" error={errors.category?.message}>
        <Select {...register("category")}>
          {cats.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Комментарий (необязательно)">
        <Input placeholder="Например: оплата по счёту №42" {...register("note")} />
      </Field>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <PlusCircle className="h-4 w-4" />
        {isSubmitting ? "Сохранение…" : "Добавить транзакцию"}
      </Button>
    </form>
  );
}

function OrderForm({ initialStatus }: { initialStatus?: string }) {
  const { done, flash } = useSubmitSuccess();
  const validStatus = ["new", "paid", "completed", "cancelled"].includes(initialStatus ?? "")
    ? (initialStatus as OrderForm["status"])
    : "paid";
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrderForm>({
    resolver: zodResolver(orderSchema),
    defaultValues: { date: today(), status: validStatus },
  });

  const onSubmit = async (values: OrderForm) => {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      flash("Заказ добавлен");
      reset({ date: today(), status: "paid", amount: undefined, channel: "" });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {done && <SuccessBanner text={done} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Сумма заказа, ₽" error={errors.amount?.message}>
          <Input type="number" step="0.01" placeholder="0" {...register("amount")} />
        </Field>
        <Field label="Дата" error={errors.date?.message}>
          <Input type="date" {...register("date")} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Статус" error={errors.status?.message}>
          <Select {...register("status")}>
            <option value="new">Новый (ожидает оплаты)</option>
            <option value="paid">Оплачен</option>
            <option value="completed">Выполнен</option>
            <option value="cancelled">Отменён</option>
          </Select>
        </Field>
        <Field label="Канал (необязательно)">
          <Input placeholder="Сайт, маркетплейс…" {...register("channel")} />
        </Field>
      </div>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <PlusCircle className="h-4 w-4" />
        {isSubmitting ? "Сохранение…" : "Добавить заказ"}
      </Button>
    </form>
  );
}
