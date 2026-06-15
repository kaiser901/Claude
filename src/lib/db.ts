import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * MVP: один бизнес = один аккаунт. Берём (или создаём) единственный аккаунт.
 * В v3 здесь будет авторизация и выбор аккаунта пользователя.
 */
export async function getAccount() {
  let account = await prisma.account.findFirst();
  if (!account) {
    account = await prisma.account.create({
      data: { name: "Мой бизнес", currency: "RUB" },
    });
  }
  return account;
}
