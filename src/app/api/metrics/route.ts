import { NextResponse } from "next/server";
import { getAccount } from "@/lib/db";
import { computeAllMetrics } from "@/lib/metrics/engine";
import { parseQuery } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const account = await getAccount();
  const { granularity, points } = parseQuery(req);
  const metrics = await computeAllMetrics(account.id, granularity, points);
  return NextResponse.json({ granularity, points, metrics });
}
