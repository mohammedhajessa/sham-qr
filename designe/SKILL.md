---
name: smartattend-design
description: Use this skill to generate well-branded interfaces and assets for SmartAttend — International Sham University's QR + ultrasonic student attendance system. Contains essential design guidelines, colors, type, fonts, logo assets, and UI kit components (Android student app, Teacher web dashboard, Admin web dashboard) for production or throwaway prototypes.
user-invocable: true
---

Read the README.md file within this skill, and explore the other available files:

- `README.md` — brand overview, content fundamentals, visual foundations, iconography
- `colors_and_type.css` — every design token (colors, typography, spacing, radii, shadows, motion) as CSS custom properties
- `assets/` — SmartAttend logo (shield + QR + soundwave mark) in two variants
- `preview/` — design-system specimen cards (colors, type, buttons, status badges, QR frame, soundwave, group card)
- `ui_kits/student_mobile/` — Android student app: Login, Home, Attendance (5 states), History, Profile
- `ui_kits/teacher_web/` — Teacher dashboard: Login, My Groups, Active Session (with rotating QR), Fullscreen QR, Session History
- `ui_kits/admin_web/` — Admin dashboard: Dashboard, Users Management, Import Students wizard

If creating visual artifacts (slides, mocks, throwaway prototypes, etc), always import `colors_and_type.css` first so tokens are available, and copy relevant assets out from `assets/` and components from `ui_kits/`. Reuse the existing JSX primitives (`Btn`, `Pill`, `Score`, `Ring`, `Avatar`, `FakeQR`, `Shell`, `Sidebar`) — do not recreate them.

If working on production code, read the rules in `README.md` (voice, status language patterns, never "Error occurred" — always what-went-wrong + what-to-do) to become an expert in designing with this brand.

If the user invokes this skill without any other guidance, ask them what they want to build or design (which surface: student mobile / teacher web / admin web; which screen or feature), ask a few questions, and act as an expert designer who outputs HTML artifacts or production code, depending on the need.
