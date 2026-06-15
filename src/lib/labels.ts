// Человекочитаемые подписи категорий и статусов (RU).

export const CATEGORY_LABELS: Record<string, string> = {
  sales: "Продажи",
  other_income: "Прочий доход",
  cogs: "Себестоимость",
  marketing: "Реклама",
  salary: "Зарплата",
  rent: "Аренда",
  tax: "Налоги",
  payable: "Счёт к оплате",
  other: "Прочее",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  new: "Ожидает оплаты",
  paid: "Оплачен",
  completed: "Выполнен",
  cancelled: "Отменён",
};

export function categoryLabel(key: string): string {
  return CATEGORY_LABELS[key] ?? key;
}

export function orderStatusLabel(key: string): string {
  return ORDER_STATUS_LABELS[key] ?? key;
}
