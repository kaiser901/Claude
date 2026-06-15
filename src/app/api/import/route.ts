import { NextResponse } from "next/server";
import { z } from "zod";
import { getAccount, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  source: z.string().default("csv"),
  rows: z.array(z.record(z.string(), z.any())).min(1, "Нет строк для импорта"),
  mapping: z.object({
    date: z.string().min(1, "Не задана колонка даты"),
    amount: z.string().min(1, "Не задана колонка суммы"),
    type: z.string().optional(),
    category: z.string().optional(),
    note: z.string().optional(),
  }),
});

function parseAmount(raw: unknown): number {
  if (typeof raw === "number") return raw;
  const cleaned = String(raw ?? "")
    .replace(/\s| /g, "")
    .replace(/₽|руб\.?/gi, "")
    .replace(",", ".");
  return Number(cleaned);
}

function normalizeType(raw: unknown, amount: number): "income" | "expense" {
  const v = String(raw ?? "").toLowerCase().trim();
  if (["expense", "расход", "списание", "debit", "-"].some((k) => v.includes(k))) return "expense";
  if (["income", "доход", "поступление", "credit", "+"].some((k) => v.includes(k))) return "income";
  return amount < 0 ? "expense" : "income";
}

export async function POST(req: Request) {
  const account = await getAccount();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
      { status: 400 },
    );
  }
  const { rows, mapping, source } = parsed.data;

  const data: {
    accountId: string;
    type: "income" | "expense";
    amount: number;
    category: string;
    note: string | null;
    date: Date;
  }[] = [];
  let skipped = 0;

  for (const row of rows) {
    const rawAmount = parseAmount(mapping.amount ? row[mapping.amount] : undefined);
    const rawDate = mapping.date ? row[mapping.date] : undefined;
    const date = new Date(rawDate as string);
    if (!isFinite(rawAmount) || isNaN(date.getTime())) {
      skipped++;
      continue;
    }
    const type = normalizeType(mapping.type ? row[mapping.type] : undefined, rawAmount);
    const category =
      (mapping.category ? String(row[mapping.category] ?? "").trim() : "") || "other";
    const note = mapping.note ? String(row[mapping.note] ?? "").trim() || null : null;
    data.push({
      accountId: account.id,
      type,
      amount: Math.abs(rawAmount),
      category,
      note,
      date,
    });
  }

  if (data.length === 0) {
    return NextResponse.json(
      { error: "Не удалось распознать ни одной строки. Проверьте маппинг колонок." },
      { status: 400 },
    );
  }

  await prisma.$transaction([
    prisma.transaction.createMany({ data }),
    prisma.importJob.create({
      data: {
        accountId: account.id,
        source,
        status: "done",
        mapping: JSON.stringify(mapping),
        rows: data.length,
      },
    }),
  ]);

  return NextResponse.json({ imported: data.length, skipped }, { status: 201 });
}
