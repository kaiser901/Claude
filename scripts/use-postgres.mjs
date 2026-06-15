// Переключает datasource Prisma на PostgreSQL для прод-сборки (Vercel).
// Локально схема остаётся на SQLite (zero-config). Скрипт меняет файл только
// во время прод-билда (эфемерно), в репозиторий изменение не коммитится.
import { readFileSync, writeFileSync } from "node:fs";

const path = "prisma/schema.prisma";
const src = readFileSync(path, "utf8");

if (!src.includes('provider = "sqlite"')) {
  console.log("Prisma datasource уже не sqlite — пропускаю.");
  process.exit(0);
}

const out = src.replace('provider = "sqlite"', 'provider = "postgresql"');
writeFileSync(path, out);
console.log("✅ Prisma datasource переключён на postgresql для прод-сборки.");
