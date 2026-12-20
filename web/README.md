# FitApp — Premium Monochrome Fullstack Edition (Next.js + PostgreSQL)

Реализация продукта FitApp в рантайме этой платформы: Next.js 16 (App Router, Turbopack),
TypeScript, Tailwind v4, Framer Motion 11, Drizzle ORM + PostgreSQL.

Запуск:
  npm install
  cp .env.example .env            # при необходимости поправьте DATABASE_URL
  npx drizzle-kit push            # создать таблицы
  npm run dev                     # http://localhost:3000 (демо-данные засеются сами)

Продуктовое и техническое описание, аудит RN-репозитория и инструкция по сборке APK — в ../PROGRESS.md.
