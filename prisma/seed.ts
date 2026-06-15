import { PrismaClient } from "@prisma/client";

type OrderStatus = "new" | "paid" | "completed" | "cancelled";

const prisma = new PrismaClient();

const DAYS = 400;
const MS_DAY = 86_400_000;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const FIRST_NAMES = ["Алексей", "Мария", "Иван", "Екатерина", "Дмитрий", "Ольга", "Сергей", "Анна", "Павел", "Наталья"];
const LAST_NAMES = ["Смирнов", "Иванова", "Кузнецов", "Попова", "Соколов", "Лебедева", "Новиков", "Морозова"];
const CHANNELS = ["Сайт", "Маркетплейс", "Розница", "Телефон", "Соцсети"];

async function main() {
  // В проде сидим только пустую БД (первый деплой). Повторные деплои не трогают
  // данные. Принудительный пересев: FORCE_SEED=1.
  const existing = await prisma.account.findFirst();
  if (existing && !process.env.FORCE_SEED) {
    console.log("ℹ️  Аккаунт уже существует — пропускаю сид (FORCE_SEED=1 для пересева).");
    return;
  }

  console.log("⏳ Очистка и наполнение базы демо-данными…");

  await prisma.transaction.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.metricSnapshot.deleteMany();
  await prisma.importJob.deleteMany();
  await prisma.account.deleteMany();

  const account = await prisma.account.create({
    data: { name: "ООО «Северная торговая компания»", currency: "RUB" },
  });

  // Клиенты
  const customers = await Promise.all(
    Array.from({ length: 45 }).map(() =>
      prisma.customer.create({
        data: {
          accountId: account.id,
          name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
          status: "active",
        },
      }),
    ),
  );
  const customerIds = customers.map((c) => c.id);

  const orders: {
    accountId: string;
    customerId: string;
    amount: number;
    status: OrderStatus;
    channel: string;
    date: Date;
  }[] = [];
  const transactions: {
    accountId: string;
    type: "income" | "expense";
    amount: number;
    category: string;
    note: string | null;
    date: Date;
  }[] = [];

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let i = 0; i < DAYS; i++) {
    const date = new Date(today.getTime() - (DAYS - 1 - i) * MS_DAY);
    const growth = 1 + 0.65 * (i / DAYS); // плавный рост ~65% за период
    const season = 1 + 0.18 * Math.sin((date.getMonth() / 12) * 2 * Math.PI - 1);
    const weekdayFactor = [0.55, 0.95, 1.05, 1.1, 1.15, 1.25, 0.8][date.getDay()];

    const ordersToday = Math.max(
      0,
      Math.round(4 * growth * season * weekdayFactor * rand(0.7, 1.3)),
    );

    let revenueToday = 0;
    for (let k = 0; k < ordersToday; k++) {
      const amount = Math.round(rand(3500, 22000) * growth * rand(0.7, 1.4));
      const roll = Math.random();
      const status: OrderStatus =
        roll < 0.55 ? "completed" : roll < 0.75 ? "paid" : roll < 0.9 ? "new" : "cancelled";

      orders.push({
        accountId: account.id,
        customerId: pick(customerIds),
        amount,
        status,
        channel: pick(CHANNELS),
        date,
      });

      if (status === "paid" || status === "completed") {
        revenueToday += amount;
        transactions.push({
          accountId: account.id,
          type: "income",
          amount,
          category: "sales",
          note: "Оплата заказа",
          date,
        });
      }
    }

    // Ежедневные расходы, привязанные к выручке
    if (revenueToday > 0) {
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: Math.round(revenueToday * rand(0.4, 0.48)),
        category: "cogs",
        note: "Себестоимость товаров",
        date,
      });
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: Math.round(revenueToday * rand(0.06, 0.11)),
        category: "marketing",
        note: "Реклама",
        date,
      });
    }

    // Зарплаты и аренда — раз в месяц (5-е число)
    if (date.getDate() === 5) {
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: Math.round(420_000 * growth),
        category: "salary",
        note: "Зарплата сотрудникам",
        date,
      });
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: 120_000,
        category: "rent",
        note: "Аренда помещения",
        date,
      });
    }
    if (date.getDate() === 20) {
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: Math.round(revenueToday * rand(2, 4)),
        category: "tax",
        note: "Налоги и взносы",
        date,
      });
    }

    // Кредиторка — счета к оплате
    if (Math.random() < 0.06) {
      transactions.push({
        accountId: account.id,
        type: "expense",
        amount: Math.round(rand(40_000, 180_000)),
        category: "payable",
        note: "Счёт поставщика",
        date,
      });
    }

    // Прочие поступления
    if (Math.random() < 0.025) {
      transactions.push({
        accountId: account.id,
        type: "income",
        amount: Math.round(rand(15_000, 90_000)),
        category: "other_income",
        note: "Прочий доход",
        date,
      });
    }
  }

  // Запись пачками
  await prisma.order.createMany({ data: orders });
  for (let i = 0; i < transactions.length; i += 1000) {
    await prisma.transaction.createMany({ data: transactions.slice(i, i + 1000) });
  }

  await prisma.importJob.create({
    data: {
      accountId: account.id,
      source: "csv",
      status: "done",
      mapping: JSON.stringify({ date: "Дата", amount: "Сумма", type: "Тип" }),
      rows: 128,
    },
  });

  console.log(
    `✅ Готово: ${orders.length} заказов, ${transactions.length} транзакций, ${customers.length} клиентов.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
