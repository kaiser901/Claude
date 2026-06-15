# Деплой на Vercel + Postgres

Приложение готово к деплою на Vercel. Локально оно работает на SQLite (zero-config),
а в проде автоматически переключается на PostgreSQL — это делает build-команда
`vercel-build` (см. `package.json`), которая:

1. переключает datasource Prisma на `postgresql` (`scripts/use-postgres.mjs`),
2. генерирует клиент и применяет схему (`prisma db push`),
3. наполняет пустую БД демо-данными (повторные деплои данные не трогают),
4. собирает Next.js.

## Шаги

### 1. Создайте бесплатную базу Postgres
Любой из вариантов:
- **Neon** — https://neon.tech (рекомендую, free tier). Создайте проект → скопируйте
  **Connection string** (вида `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require`).
- или **Vercel Postgres** — прямо в дашборде Vercel (Storage → Create → Postgres).

### 2. Импортируйте репозиторий в Vercel
1. https://vercel.com/new → **Import Git Repository** → выберите `kaiser901/Claude`.
2. Branch: `claude/greeting-g6y10f` (или смержите её в `main` и деплойте `main`).
3. Framework Preset определится как **Next.js** автоматически.
4. Build Command менять не нужно — Vercel сам подхватит скрипт `vercel-build`.

### 3. Добавьте переменную окружения
В **Project Settings → Environment Variables** добавьте:

| Name | Value |
|------|-------|
| `DATABASE_URL` | строка подключения Postgres из шага 1 |

(Опционально `FORCE_SEED=1`, если нужно пересеять демо-данные при следующем деплое.)

### 4. Deploy
Нажмите **Deploy**. Первый билд создаст схему и наполнит БД демо-данными.
После сборки получите публичный URL вида `https://ваш-проект.vercel.app`.

## Локальная разработка (без изменений)

```bash
npm install
npm run db:push
npm run db:seed
npm run dev   # http://localhost:3000
```

Локально `DATABASE_URL` остаётся `file:./dev.db` (SQLite) — Postgres не нужен.

## Заметки
- Схема данных одинакова для SQLite и Postgres (без СУБД-специфичных типов),
  поэтому переключение провайдера безопасно.
- Демо-сид идемпотентен: на непустой БД он пропускается, так что редеплой не
  стирает введённые данные (если не задан `FORCE_SEED=1`).
- `binaryTargets` в `schema.prisma` включает `rhel-openssl-3.0.x` для serverless-
  рантайма Vercel.
