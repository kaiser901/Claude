import { NextResponse } from "next/server";
import { z } from "zod";
import { getAccount, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  amount: z.coerce.number().positive("Сумма должна быть больше нуля").optional(),
  status: z.enum(["new", "paid", "completed", "cancelled"]).optional(),
  channel: z.string().nullable().optional(),
  date: z.coerce.date().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const account = await getAccount();
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
      { status: 400 },
    );
  }
  const result = await prisma.order.updateMany({
    where: { id, accountId: account.id },
    data: parsed.data,
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const account = await getAccount();
  const result = await prisma.order.deleteMany({
    where: { id, accountId: account.id },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
