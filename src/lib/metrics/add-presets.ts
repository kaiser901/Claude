// Предзаполнение формы ввода под конкретную метрику (клиент-безопасно).

export interface AddPreset {
  tab: "transaction" | "order";
  type?: "income" | "expense";
  category?: string;
  status?: string;
}

const PRESETS: Record<string, AddPreset> = {
  revenue: { tab: "transaction", type: "income", category: "sales" },
  gross_profit: { tab: "transaction", type: "expense", category: "cogs" },
  gross_margin: { tab: "transaction", type: "expense", category: "cogs" },
  net_profit: { tab: "transaction", type: "expense" },
  cash_flow: { tab: "transaction", type: "income" },
  orders_count: { tab: "order", status: "paid" },
  avg_check: { tab: "order", status: "paid" },
  conversion: { tab: "order", status: "new" },
  receivables: { tab: "order", status: "new" },
  payables: { tab: "transaction", type: "expense", category: "payable" },
};

export function addPresetQuery(key: string): string {
  const p = PRESETS[key];
  if (!p) return "";
  const params = new URLSearchParams();
  params.set("tab", p.tab);
  if (p.type) params.set("type", p.type);
  if (p.category) params.set("category", p.category);
  if (p.status) params.set("status", p.status);
  return `?${params.toString()}`;
}
