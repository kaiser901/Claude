import { NextResponse } from "next/server";
import { z } from "zod";
import { getAccount, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive("Сумма должна быть больше нуля"),
  category: z.string().min(1, "Укажите категорию"),
  note: z.string().optional(),
  date: z.coerce.date(),
});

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
  const tx = await prisma.transaction.create({
    data: { accountId: account.id, ...parsed.data },
  });
  return NextResponse.json({ transaction: tx }, { status: 201 });
}

export async function GET() {
  const account = await getAccount();
  const transactions = await prisma.transaction.findMany({
    where: { accountId: account.id },
    orderBy: { date: "desc" },
    take: 50,
  });
  return NextResponse.json({ transactions });
}
