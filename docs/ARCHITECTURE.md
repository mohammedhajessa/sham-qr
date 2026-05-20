# SmartAttend — Architecture Notes

## Layers

```
┌───────────────────────────────────────────────────┐
│  Student Android app (Kotlin, MVVM)               │
│    - ML Kit QR scanner                            │
│    - AudioRecord + ggwave decoder                 │
│    - Retrofit client                              │
└────────────┬──────────────────────────────────────┘
             │
┌────────────┴──────────────┐    ┌──────────────────┐
│  Teacher/Admin Web        │    │  Backend API     │
│  (React + Vite + Redux)   │───▶│  Express + Prisma│
│    - SSE QR/sound stream  │    │    - HMAC tokens │
│    - ggwave WASM broadcast│    │    - SSE hub     │
│    - Recharts + xlsx      │    │    - bcrypt auth │
└───────────────────────────┘    └────────┬─────────┘
                                          │
                                  ┌───────┴────────┐
                                  │ SQLite (dev)   │
                                  │ Postgres later │
                                  └────────────────┘
```

## Token rotation

```
t0           t1           t2           t3
│            │            │            │
│  window=N  │ window=N+1 │ window=N+2 │
│            │            │            │
│ token =                                │
│   HMAC(secret, sessionId + ":" + N)    │
│                                        │
│ server accepts (N) and (N-1) only      │
│ → ≤20 s total validity window          │
```

The session `secret` never leaves the backend. The mobile client only ever
sees the derived token inside the QR code and the ultrasonic burst.

## SSE topology

- `GET /sessions/:id/qr-stream` — outbound broadcast to the teacher dashboard
  (1 subscriber). Emits a fresh `token` event every 10 s.
- `GET /sessions/:id/live` — fan-out of attendance events. The hub is an
  in-process pub/sub keyed by session id. Good enough for a single API node;
  swap for Redis pub/sub to horizontally scale.

## Request/response flow for a single attendance

```
Student App                Backend                  Database
    │                          │                         │
    │  POST /attendance/submit │                         │
    │─────────────────────────▶│                         │
    │                          │  findUnique session     │
    │                          │────────────────────────▶│
    │                          │  findUnique enrollment  │
    │                          │────────────────────────▶│
    │                          │  findUnique record      │
    │                          │────────────────────────▶│
    │                          │  verifySubmission()     │
    │                          │                         │
    │                          │  create record          │
    │                          │────────────────────────▶│
    │                          │  liveHub.broadcast()    │
    │  201 {status, score}     │                         │
    │◀─────────────────────────│                         │
```

## Data model — FK overview

```
users 1─1 students
users 1─N groups (as teacher)
groups N─M students (via group_students)
groups 1─N sessions
classrooms 1─N sessions
sessions 1─N attendance_records
students 1─N attendance_records
```
