# SmartAttend

Student attendance system using rotating QR + ultrasonic sound verification.
Graduation project — International Sham University, 2026.

## Monorepo layout

| Folder | Purpose |
|---|---|
| `backend/` | Node.js + Express + Prisma API (SQLite now, Postgres later) |
| `web/` | React + Vite dashboard for teachers and admins |
| `android/` | Kotlin student app (QR + ultrasonic capture) |
| `docs/` | UML diagrams, API contract, user manuals |
| `designe/` | UI kit / design reference |

See `SmartAttend_Project_Description.md` for the full project specification.

## Quick start (backend)

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Switching from SQLite to PostgreSQL

1. Edit `backend/prisma/schema.prisma`: change `provider = "sqlite"` to `provider = "postgresql"` and set `url = env("DATABASE_URL")`.
2. Delete `backend/prisma/migrations/`.
3. Run `npx prisma migrate dev --name init`.
4. Re-run the seed script.

No application code changes required.
