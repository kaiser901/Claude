import { NextResponse } from "next/server";
import { z } from "zod";
import { getAccount, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  amount: z.coerce.number().positive("Сумма должна быть больше нуля"),
  status: z.enum(["new", "paid", "completed", "cancelled"]).default("new"),
  channel: z.string().optional(),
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
  const order = await prisma.order.create({
    data: { accountId: account.id, ...parsed.data },
  });
  return NextResponse.json({ order }, { status: 201 });
}
