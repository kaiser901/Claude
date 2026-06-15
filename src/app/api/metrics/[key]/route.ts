import { NextResponse } from "next/server";
import { getAccount } from "@/lib/db";
import { computeMetric } from "@/lib/metrics/engine";
import { parseQuery } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const account = await getAccount();
  const { granularity, points } = parseQuery(req);
  const metric = await computeMetric(account.id, key, granularity, points);
  if (!metric) {
    return NextResponse.json({ error: "Метрика не найдена" }, { status: 404 });
  }
  return NextResponse.json({ granularity, points, metric });
}
