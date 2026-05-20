# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

**SmartAttend** — QR + ultrasonic attendance system. Graduation project, International Sham University 2026.

- `backend/` — Node.js + Express + Prisma API (SQLite for dev, swap to PostgreSQL for prod)
- `web/` — React + Vite dashboard (teacher + admin roles)
- `android/` — flutter student app (stub, tracked separately)
- `docs/` — Architecture docs and API reference

## Commands

### Backend

```bash
cd backend
npm install
npm run dev          # tsx watch — hot reload on port 4000
npm run build        # tsc compile to dist/
npm run lint         # tsc --noEmit (type-check only, no ESLint)
npm test             # vitest run (all tests)
npm test -- --reporter=verbose  # single test file: npx vitest run src/services/token.test.ts

npm run db:generate  # regenerate Prisma client after schema changes
npm run db:migrate   # prisma migrate dev (interactive)
npx prisma db push   # apply schema changes non-interactively (CI / Windows)
npm run db:seed      # tsx prisma/seed.ts — idempotent upserts
npm run db:studio    # Prisma Studio on http://localhost:5555
npm run db:reset     # drop + re-migrate + re-seed (destructive)
```

### Web

```bash
cd web
npm install
npm run dev          # Vite dev server on port 5173
npm run build        # tsc -b + vite build
npm run lint         # tsc --noEmit
npm test             # vitest run
```

### Environment — `backend/.env`

```
DATABASE_URL="file:./dev.db"
JWT_ACCESS_SECRET=<min 16 chars>
JWT_REFRESH_SECRET=<min 16 chars>
# optional:
PORT=4000
CORS_ORIGIN=http://localhost:5173
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
```

`src/lib/env.ts` validates all vars with Zod at startup and exits early on misconfiguration.

Web uses `VITE_API_URL` (defaults to `http://localhost:4000`).

## Architecture

### Backend

**Request lifecycle:** `requestId` middleware → `helmet`/`cors` → route → `auditAdmin` middleware (for `/admin/*`) → route handler → `errorHandler`.

**Auth flow:** `POST /auth/login` → short-lived JWT access token (15m, in response body) + long-lived refresh token (7d, HttpOnly cookie). Refresh via `POST /auth/refresh`. All protected routes use `requireAuth` middleware (`src/middleware/auth.ts`) which verifies the Bearer token. `RequireRole` middleware enforces ADMIN/TEACHER separation.

**Attendance verification pipeline** (`src/services/verification.ts`) — runs in this exact order, short-circuits on reject:

1. Session exists + ACTIVE
2. Student enrolled in session's group
3. No duplicate record for this session
4. QR token valid (HMAC, 10-second rotating window — `src/services/token.ts`)
5. Nonce check — atomic `SubmissionNonce` insert; duplicate = `P2002` → `AUTH_REPLAY`
6. Device binding — lock-on-first; mismatch → `DEVICE_MISMATCH` hard reject
7. Geofence — haversine check (`src/services/geofence.ts`); miss → FLAGGED (soft, not rejected)
8. Persist `AttendanceRecord` + broadcast live event

**Rejection side-effects:** rejected attempts are broadcast to the teacher's live SSE feed (ephemeral, no DB record) and written to `AuditLog`.

**Verification score:** `40×qrValid + 40×soundValid + 20×geofenceValid`. PRESENT requires all three valid; FLAGGED covers sound-missing or geofence-miss.

**Live feed (SSE):** `src/services/liveHub.ts` — in-process pub/sub. Two SSE streams per session: `GET /sessions/:id/qr-stream` (QR token rotation every ~10s) and `GET /sessions/:id/live` (attendance events). EventSource cannot send auth headers, so the access token is passed as `?access_token=` query param (`sseUrl()` in `web/src/lib/api/client.ts`).

**Admin audit:** `src/middleware/audit.ts` wraps all `POST`/`PATCH`/`DELETE` on `/admin/*` and writes `AuditLog` rows automatically. Attendance rejections are audit-logged explicitly in `verification.ts`.

**Pagination:** `src/lib/pagination.ts` — `parsePaging(query)` → `{ page, limit, skip, take }`, `paged(data, total, page, limit)` → `{ data, total, page, limit, pages }`. Used on all admin list endpoints.

**SQLite caveat:** `prisma.createMany` does **not** support `skipDuplicates` on SQLite. Always pre-filter duplicates manually before calling `createMany`.

### Web

**State management:** Redux Toolkit. `authSlice` holds `{ user, accessToken, status }`. `uiSlice` holds the toast queue. Access token is mirrored into `web/src/lib/api/client.ts` via `setAccessToken()` so API functions don't import the store directly (avoids circular deps).

**Routing / auth guard:** `RoleHome` at `/` redirects to `/admin` or `/teacher` based on role. `RequireAuth` wraps layouts and checks the Redux auth state + role list. Admin routes are under `/admin/*` (ADMIN only); teacher routes under `/teacher/*` (TEACHER or ADMIN).

**API client:** `web/src/lib/api/client.ts` — `apiFetch<T>()` handles auth headers, JSON parse, and throws `ApiError` on non-2xx. `sseUrl()` appends `?access_token=` for EventSource URLs.

**Ultrasonic (ggwave):** `web/src/lib/ggwave/` wraps the ggwave WASM library. `audioInput.ts` uses `createScriptProcessor(4096)` — the AudioContext **must** be in running state before `onaudioprocess` fires; `openMic()` calls `resumeAudio()` first. `core.ts` decode always returns `Int8Array` (never null); check `raw.length === 0` for silence. Copy bytes out of WASM heap immediately (`new Uint8Array(raw)`) before any subsequent WASM call. Protocol: `GGWAVE_PROTOCOL_ULTRASOUND_FAST` (ggwave enum index = **4**, not 6 — index 6 is `DT_NORMAL`, a fully-audible dual-tone). `broadcaster.ts` encodes at volume **25** (`EMIT_VOLUME` in `protocol.ts`); higher values clip the encoder and create harmonics audible below the 15 kHz carrier.

**External heterodyne shift (required for inaudibility).** ggwave 0.4.0's WASM exposes no API to relocate the carrier, and its native ULTRASOUND band (~15–17 kHz) is audible to most listeners under ~30. To put the over-the-air signal above adult hearing, both broadcaster and listener wrap their I/O with a single-sideband (SSB) frequency shifter (`web/src/lib/ggwave/shift.ts`, class `SsbShift`):
- TX: `broadcaster.emitOnce` runs each ggwave-encoded waveform through `shifter.shiftUp()` before `playSamples`. The output spectrum lifts from 15–17 kHz to **17.5–19.5 kHz** (`CARRIER_SHIFT_HZ = 2_500`).
- RX: `listener` runs every mic chunk through `shifter.shiftDown()` before passing the bytes to `gg.module.decode`. ggwave then sees its native band exactly as before.
- SSB (Hilbert + complex multiply) is used instead of plain cos modulation to suppress the lower-sideband mirror that would otherwise land at audible 12.5–14.5 kHz. The Hilbert transform is a 65-tap FIR (32-sample group delay).
- The output graph in `audioOutput.ts` keeps a `BiquadFilter` highpass at `HIGHPASS_CUTOFF_HZ = 17_000` as a safety net for residual lower-sideband leakage from the FIR's finite stopband attenuation.
- `SsbShift` is **stateful** (phase accumulator + FIR tail buffer + delay line). Every `start()` calls `shifter.reset()`. Phase continuity across mic chunks is required for correct demodulation.
- Any non-web listener (e.g. the future Android student app) **must** implement the same `shiftDown` (or shift the receive carrier-detection bins) to decode the over-the-air signal. If matching can't be done, lower `CARRIER_SHIFT_HZ` so the carrier remains in ggwave's native band — it'll be audible, but compatible with an unmodified ggwave receiver.

**UI primitives:** `web/src/components/ui.tsx` — `Btn`, `Pill`, `Score`, `Avatar`, `StatCard`. `Modal.tsx` — focus-trapped overlay. `DataTable.tsx` — column config + pagination. `Toast.tsx` + `useToast` hook — top-right transient notifications. Reuse these everywhere; don't create new primitives for the same purpose.

**CSS tokens:** defined in `web/src/styles.css` (variables like `--sa-accent`, `--sa-border`, `--sa-fg-2`, `--sa-danger`). Shared classes: `.shell-header`, `.shell-body`, `.sidebar`, `.form-field`, `.form-label`, `.form-input`, `.td-link`, `.td-mono`, `.td-muted`.

## Data model key points

- `User` covers ADMIN and TEACHER roles. `Student` is a separate model joined to `User` 1:1 (`userId @unique`). The student app authenticates as a `User` with role STUDENT.
- `Session` state machine: `CREATED → ACTIVE → ENDED`. Only ACTIVE sessions accept attendance.
- `DeviceBinding` — one per student (`studentId @unique`). Admin resets via `POST /admin/device-bindings/:studentId/reset`.
- `SubmissionNonce` — unique on `(sessionId, studentId, window)` enforced at DB level; Prisma error `P2002` = replay attempt.
- `AuditLog` — append-only, never mutated.
- SQLite in dev; change `provider` in `schema.prisma` + delete `migrations/` + re-migrate to switch to PostgreSQL. No application code changes needed.
