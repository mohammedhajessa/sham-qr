# SmartAttend Backend

Node 20 + Express + Prisma API for the SmartAttend attendance system.
Uses SQLite during development so you can run everything with zero external
services. The schema and Prisma code are Postgres-compatible — switching
providers is a one-line change in `prisma/schema.prisma`.

## First-time setup

```bash
npm install
cp .env.example .env          # already provided in dev
npm run db:migrate            # creates prisma/dev.db
npm run db:seed               # admin / teacher / 5 students
npm run dev                   # http://localhost:4000
```

## Demo accounts (password: `password123`)

| Role    | Email                       |
|---------|-----------------------------|
| Admin   | admin@university.edu        |
| Teacher | altawel@university.edu      |
| Student | maya@university.edu         |
| Student | razan@university.edu        |
| ...     | ahmad / lina / omar @ ...   |

## Scripts

| Command            | Purpose                                    |
|--------------------|--------------------------------------------|
| `npm run dev`      | Start API with tsx watch                   |
| `npm run db:migrate` | Create/apply Prisma migrations           |
| `npm run db:seed`    | Reseed demo data                         |
| `npm run db:studio`  | Open Prisma Studio                       |
| `npm run db:reset`   | Drop DB and re-run migrations + seed     |
| `npm test`           | Run unit tests (vitest)                  |
| `npm run build`      | Compile TS → `dist/`                     |

## Switching to PostgreSQL later

1. Install Postgres and create a database.
2. In `prisma/schema.prisma` change `provider = "sqlite"` → `"postgresql"`.
3. Set `DATABASE_URL="postgresql://user:pass@localhost:5432/smartattend"`.
4. `rm -rf prisma/migrations` and run `npm run db:migrate -- --name init`.
5. Re-run `npm run db:seed`.

## API surface (abridged)

- `POST /auth/login` — email + password → access JWT + refresh cookie.
- `GET  /auth/me` — current user.
- `POST /auth/refresh` — rotate access token via refresh cookie.
- `POST /admin/users` / `POST /admin/students` / `POST /admin/groups` / ... — CRUD.
- `POST /admin/students/import` — bulk Excel import (base64 body).
- `GET  /admin/reports/attendance.xlsx` — export.
- `POST /sessions` → `POST /sessions/:id/activate` → `POST /sessions/:id/end`.
- `GET  /sessions/:id/qr-stream` — SSE, emits rotating token every 10s.
- `GET  /sessions/:id/live` — SSE, emits attendance events as they land.
- `POST /attendance/submit` — student submits QR + sound token.
- `GET  /me/groups` / `GET /me/attendance` — student app endpoints.
