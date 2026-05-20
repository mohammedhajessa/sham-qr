# Student Mobile — UI Kit

Android app for students. Portrait orientation, custom SmartAttend visual language (not Material 3 defaults).

## Files
- `index.html` — gallery + interactive click-through prototype (login → home → scan → success)
- `PhoneFrame.jsx` — SmartAttend-branded device shell (status bar, gesture nav, no top app bar — screens render their own)
- `Primitives.jsx` — shared atoms: `Btn`, `Pill`, `Score`, `Ring`, `Avatar`, `VerifyBadge`, `SA` token object
- `Screens.jsx` — the six screens: `LoginScreen`, `HomeScreen`, `AttendanceScreen`, `HistoryScreen`, `ProfileScreen`, `BottomNav`

## Screens covered
Login · Home · Attendance (5 states: ready, QR detected, submitting, success, rejected) · History · Profile.

Splash and the device-incompatible warning state (State 6) are omitted from v1.
