# Teacher Web — UI Kit

Desktop-first dashboard for lecturers. 240px sidebar + content area. The core screen is the Active Session view, which must be glanceable from across a room and has a full-screen QR mode.

## Files
- `index.html` — interactive prototype: Login → My Groups → Active Session → Fullscreen QR
- `Shell.jsx` — shared layout: `Sidebar`, `Shell`, `WBtn`, `StatCard`, `WPill`, `WScore`, `WAvatar`, `FakeQR`, `SA` tokens. Also consumed by admin kit.
- `TeacherScreens.jsx` — `TeacherLogin`, `MyGroupsScreen`, `ActiveSessionScreen`, `FullscreenQR`, `SessionHistoryScreen`

## Notes
- `FakeQR` renders a decorative-only QR pattern — it is NOT a scannable code. For real products, swap in `qrcode.js`.
- The active session's QR refreshes every 10 seconds (countdown visible). The countdown bar turns amber under 3 seconds.
- Statistics page not implemented; clicking "Statistics" currently falls through to Session History.
