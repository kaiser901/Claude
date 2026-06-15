import { NextResponse } from "next/server";
import { getAccount } from "@/lib/db";
import { getMetricRecords } from "@/lib/metrics/records";
import { parseQuery } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const account = await getAccount();
  const { granularity, points } = parseQuery(req);
  const url = new URL(req.url);
  const offsetParam = Number(url.searchParams.get("offset"));
  const offset = Number.isFinite(offsetParam) && offsetParam > 0 ? Math.floor(offsetParam) : 0;
  const result = await getMetricRecords(account.id, key, granularity, points, offset);
  if (!result) {
    return NextResponse.json({ error: "Метрика не найдена" }, { status: 404 });
  }
  return NextResponse.json(result);
}
