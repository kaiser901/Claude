"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";
import { useQueryClient } from "@tanstack/react-query";
import { UploadCloud, FileSpreadsheet, CheckCircle2, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Field, Select, Button } from "@/components/ui";

type Row = Record<string, string>;
type Mapping = { date: string; amount: string; type: string; category: string; note: string };

const NONE = "—";

function guess(columns: string[], keywords: string[]): string {
  const found = columns.find((c) => keywords.some((k) => c.toLowerCase().includes(k)));
  return found ?? NONE;
}

export default function ImportPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [mapping, setMapping] = useState<Mapping>({
    date: NONE,
    amount: NONE,
    type: NONE,
    category: NONE,
    note: NONE,
  });
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = (file: File) => {
    setError(null);
    setResult(null);
    setFileName(file.name);
    Papa.parse<Row>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const cols = (res.meta.fields ?? []).filter(Boolean);
        setColumns(cols);
        setRows(res.data);
        setMapping({
          date: guess(cols, ["дата", "date", "число"]),
          amount: guess(cols, ["сумма", "amount", "оборот", "приход", "расход"]),
          type: guess(cols, ["тип", "type", "операц"]),
          category: guess(cols, ["катег", "category", "назнач"]),
          note: guess(cols, ["коммент", "note", "описан", "примеч"]),
        });
      },
      error: () => setError("Не удалось прочитать файл. Убедитесь, что это корректный CSV."),
    });
  };

  const runImport = async () => {
    if (mapping.date === NONE || mapping.amount === NONE) {
      setError("Сопоставьте как минимум колонки «Дата» и «Сумма».");
      return;
    }
    setBusy(true);
    setError(null);
    const clean = (v: string) => (v === NONE ? undefined : v);
    const res = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "csv",
        rows,
        mapping: {
          date: mapping.date,
          amount: mapping.amount,
          type: clean(mapping.type),
          category: clean(mapping.category),
          note: clean(mapping.note),
        },
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Ошибка импорта");
      return;
    }
    setResult(data);
    qc.invalidateQueries({ queryKey: ["metrics"] });
    qc.invalidateQueries({ queryKey: ["metric"] });
  };

  const downloadSample = () => {
    const csv =
      "Дата,Сумма,Тип,Категория,Комментарий\n" +
      "2026-06-01,150000,доход,sales,Оплата заказа\n" +
      "2026-06-02,-45000,расход,cogs,Закупка товара\n" +
      "2026-06-03,-12000,расход,marketing,Реклама\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "пример-импорта.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const fields: { key: keyof Mapping; label: string; required?: boolean }[] = [
    { key: "date", label: "Дата", required: true },
    { key: "amount", label: "Сумма", required: true },
    { key: "type", label: "Тип (доход/расход)" },
    { key: "category", label: "Категория" },
    { key: "note", label: "Комментарий" },
  ];

  return (
    <>
      <PageHeader title="Импорт CSV/Excel" subtitle="Загрузите выписку банка или 1С — сопоставьте колонки и импортируйте" />
      <div className="mx-auto max-w-3xl px-5 py-7 sm:px-8">
        {/* Шаг 1: загрузка */}
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40"
        >
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-medium text-ink">
            {fileName ? fileName : "Перетащите CSV-файл или нажмите для выбора"}
          </p>
          <p className="mt-1 text-[12px] text-ink-faint">
            Поддерживается CSV (Excel — сохраните как CSV).{" "}
            <button
              onClick={(e) => {
                e.stopPropagation();
                downloadSample();
              }}
              className="font-medium text-brand-600 underline-offset-2 hover:underline"
            >
              Скачать пример
            </button>
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-negative">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">
            <CheckCircle2 className="h-4 w-4" />
            Импортировано {result.imported} строк{result.skipped > 0 ? `, пропущено ${result.skipped}` : ""}.
          </div>
        )}

        {/* Шаг 2: маппинг + предпросмотр */}
        {columns.length > 0 && !result && (
          <div className="mt-6 animate-fade-up rounded-2xl border border-line bg-surface p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <FileSpreadsheet className="h-4 w-4 text-ink-faint" />
              Сопоставление колонок
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <Field key={f.key} label={`${f.label}${f.required ? " *" : ""}`}>
                  <Select
                    value={mapping[f.key]}
                    onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value }))}
                  >
                    <option value={NONE}>{NONE}</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
            </div>

            <h3 className="mt-6 mb-2 text-[13px] font-medium text-ink-soft">
              Предпросмотр (первые 5 строк)
            </h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-canvas text-ink-faint">
                  <tr>
                    {columns.map((c) => (
                      <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t border-line">
                      {columns.map((c) => (
                        <td key={c} className="whitespace-nowrap px-3 py-2 text-ink-soft tnum">
                          {r[c]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-[13px] text-ink-faint">Всего строк: {rows.length}</span>
              <Button onClick={runImport} disabled={busy}>
                {busy ? "Импорт…" : "Импортировать"}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
