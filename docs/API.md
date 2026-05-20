# SmartAttend API

Base URL: `http://localhost:4000` (dev)

Auth: Bearer access token in `Authorization` header.
Refresh is carried by the `sa_refresh` http-only cookie set by `/auth/login`.

## Auth

| Method | Path | Roles | Body |
|---|---|---|---|
| POST | `/auth/login` | — | `{email, password}` |
| POST | `/auth/refresh` | — | (cookie) |
| POST | `/auth/logout` | — | — |
| GET  | `/auth/me` | any | — |

## Admin

All require role `ADMIN`.

| Method | Path | Purpose |
|---|---|---|
| GET  | `/admin/users` | list teachers/admins |
| POST | `/admin/users` | create `{email, password, fullName, role}` |
| DELETE | `/admin/users/:id` | delete user |
| GET  | `/admin/students` | list students |
| POST | `/admin/students` | create `{email, password, fullName, studentNo}` |
| POST | `/admin/students/import` | bulk import `{fileBase64}` |
| GET  | `/admin/classrooms` | list |
| POST | `/admin/classrooms` | `{name, capacity}` |
| DELETE | `/admin/classrooms/:id` | delete |
| GET  | `/admin/groups` | list |
| POST | `/admin/groups` | `{name, teacherId}` |
| GET  | `/admin/groups/:id/students` | enrollments |
| POST | `/admin/groups/:id/students` | `{studentIds: []}` |
| DELETE | `/admin/groups/:groupId/students/:studentId` | unenroll |
| GET  | `/admin/reports/attendance.xlsx?groupId=` | Excel export |

## Sessions

Roles: `TEACHER`, `ADMIN`.

| Method | Path | Purpose |
|---|---|---|
| GET  | `/sessions` | list visible sessions |
| POST | `/sessions` | create `{groupId, classroomId, startAt?}` |
| GET  | `/sessions/:id` | session + records |
| POST | `/sessions/:id/activate` | start rotating tokens |
| POST | `/sessions/:id/end` | close, mark absentees |
| GET  | `/sessions/:id/qr-stream` | **SSE** — emits `event: token` every 10 s |
| GET  | `/sessions/:id/live` | **SSE** — emits `event: attendance` as students arrive |

### qr-stream payload

```
event: token
data: {"qrPayload":"<id>.<window>.<hmac>","soundToken":"<hex16>","window":17000,"expiresAt":1713456781000}
```

The teacher UI should render `qrPayload` as a QR image and feed `soundToken`
to ggwave for ultrasonic broadcast, then repeat every 10 seconds.

## Attendance (student)

| Method | Path | Purpose |
|---|---|---|
| POST | `/attendance/submit` | `{sessionId, qrPayload, soundToken?, deviceFingerprint}` |

Rate-limited at 10 req/s per IP.

Response:

```json
{"status": "PRESENT" | "FLAGGED", "verificationScore": 100|60, "qrValid": true, "soundValid": true}
```

- `PRESENT` — both QR and sound token valid (score 100)
- `FLAGGED` — QR valid but sound missing/invalid (score 60, for teacher review)
- 400 `InvalidQr` — QR invalid or expired
- 409 `Conflict` — duplicate submission

## Student self-serve

| Method | Path | Purpose |
|---|---|---|
| GET  | `/me/groups` | enrolled groups + attendance % |
| GET  | `/me/attendance` | last 200 attendance records |
| GET  | `/me/active-session/:groupId` | active session id if any |

## Verification score

| QR | Sound | Score | Status |
|---|---|---|---|
| ✓ | ✓ | 100 | PRESENT |
| ✓ | ✗ | 60 | FLAGGED |
| ✗ | — | 0 | request rejected (no record written) |
