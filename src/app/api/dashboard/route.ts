import { NextResponse } from "next/server";
import { getAccount } from "@/lib/db";
import { METRICS, DOMAIN_LABELS } from "@/lib/metrics/registry";

export const dynamic = "force-dynamic";

/**
 * Конфигурация дашборда: список доступных метрик с метаданными и порядком.
 * В v2 здесь будет персональный порядок/видимость карточек (drag-and-drop).
 */
export async function GET() {
  const account = await getAccount();
  return NextResponse.json({
    account: { id: account.id, name: account.name, currency: account.currency },
    domains: DOMAIN_LABELS,
    metrics: METRICS.map((m, i) => ({
      key: m.key,
      title: m.title,
      domain: m.domain,
      unit: m.unit,
      order: i,
      visible: true,
    })),
  });
}
