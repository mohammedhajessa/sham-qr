# SmartAttend Web (Teacher + Admin Dashboard)

React + Vite + Redux Toolkit. Consumes the backend API on port 4000.

## Setup

```bash
cd web
npm install
npm run dev    # http://localhost:5173
```

Pages to implement (Phase 3):

- `/login`
- Teacher shell:
  - `/teacher/groups` — list of assigned groups
  - `/teacher/sessions/new` — create session wizard
  - `/teacher/sessions/:id/live` — full-screen rotating QR (via SSE `/sessions/:id/qr-stream`) + ggwave broadcast + live attendance list (via SSE `/sessions/:id/live`)
  - `/teacher/sessions` — history
- Admin shell:
  - `/admin/users`, `/admin/students`, `/admin/classrooms`, `/admin/groups`
  - Bulk student import (base64-encoded xlsx)
  - Reports dashboard (Recharts) + Excel download

## Key integrations

- **QR rendering**: `qrcode` generates the payload received on each `token` SSE event; swap the canvas every 10s.
- **Ultrasonic broadcast**: see `src/lib/sound` + `docs/ULTRASONIC_PROTOCOL.md`.
- **Live attendance**: consume `attendance` events from `/sessions/:id/live` and prepend to the list. Show verification score badge (100 = green, 60 = amber, 0 = red).

## Ultrasonic module layout

```
src/lib/ggwave/   L1 library wrapper (WASM + WebAudio I/O; swap-in replaceable)
src/lib/sound/    L2 domain services (protocol constants, broadcaster, listener)
src/hooks/        L3 React glue
src/pages/        L4 UI
```

- `docs/ULTRASONIC_PROTOCOL.md` is the cross-platform contract (web + Android + backend).
- `SoundBroadcaster.setToken(...)` is driven externally — future SSE consumer swaps
  tokens on each backend `token` event without touching L1 or L2.
- Loopback demo page: `/` (set in `App.tsx`) — verifies emit → mic decode before
  wiring the real teacher dashboard.
