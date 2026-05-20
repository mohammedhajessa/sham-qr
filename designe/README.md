# SmartAttend Design System

**Product:** SmartAttend — QR + Ultrasonic Student Attendance System
**Client:** International Sham University
**Year:** 2026
**Type:** Graduation project — multi-surface system design

---

## What SmartAttend is

SmartAttend verifies student presence in a classroom through **two layers**:

1. A **rotating QR code** (refreshed every 10 seconds) displayed on the classroom projector
2. An **inaudible ultrasonic token** broadcast through the classroom speakers and captured by the student's phone mic

The student must pass **both** checks for attendance to register. One without the other means "physically outside the room" or "fraud attempt" → rejected. The system therefore earns trust through the feeling of verification — something close to an airport boarding-pass scan or a contactless payment confirmation.

## Three surfaces

| Surface | Users | Platform |
|---|---|---|
| **Mobile app** | Students | Android (Kotlin) |
| **Teacher dashboard** | Lecturers running sessions | Web (React) — desktop + tablet |
| **Admin dashboard** | University operations | Web (React) — desktop |

Each surface has its own visual density and priority:
- Mobile is **single-focus** — the camera + ultrasonic capture is the entire point.
- Teacher is **glanceable** — one screen lives on a projector, another is a live roster.
- Admin is **data-dense** — tables, imports, reports.

## Sources used to build this system

- **Design brief** — written spec provided by the user (color palette, typography preferences, screen-by-screen breakdown, UX principles, deliverable priorities). All visual decisions below trace back to the brief — there was no existing codebase or Figma file.
- **No existing UI code or production assets** — this is a green-field design system. Everything in `assets/` is generated here against the brief's aesthetic direction.

---

## Index

```
/                         root
├── README.md             this file
├── SKILL.md              skill manifest (cross-compatible w/ Claude Code skills)
├── colors_and_type.css   design tokens (colors, type, radii, shadows, spacing)
├── assets/               logo, iconography references
├── fonts/                (loaded from Google Fonts — see colors_and_type.css)
├── preview/              design system cards (rendered in the Design System tab)
└── ui_kits/
    ├── student_mobile/   Android student app UI kit
    ├── teacher_web/      teacher dashboard UI kit
    └── admin_web/        admin dashboard UI kit
```

Start with **`colors_and_type.css`** for tokens, then jump into any `ui_kits/*/index.html` for a working click-through prototype.

---

## Content fundamentals

**Voice:** calm, confident, direct. The system is a piece of infrastructure students rely on twice a day — it should feel like a well-designed turnstile, not a product trying to delight.

**Person:** we address the student directly as **"you"** ("Your presence, verified.", "Point at the QR code"). Admin/teacher copy is more neutral/object-oriented ("24 / 38 students", "Sessions this week").

**Casing:** Sentence case for everything except single-word pills (`PRESENT`, `ABSENT`, `LATE`, `LIVE`) which use ALL CAPS to read from across a room.

**Numbers:** always numerals, never spelled out. Percentages always shown with `%` suffix, no space.

**Status language examples (lifted from the brief):**
- "Attendance Recorded!" ✓
- "Both checks passed!"
- "Attendance Rejected"
- "Sound signal not detected — are you inside the classroom?"
- "Your device may have limited sound detection."

Note the **explain-what-to-do** pattern in errors: never "Error occurred" — always *what went wrong* + *what to do*.

**Emoji:** used sparingly and only as **functional icons** inline with text where a glyph is genuinely clearer than a word — ✅ for a verified check, ❌ for a failed check, ⚡ for "live right now", 🎤 for microphone status. Never decorative.

**Tone contrast vs anti-examples:**
- Not jargon-heavy: avoid "biometric token exchange failed" → say "We didn't hear the room signal"
- Not cheerful: avoid "Yay! You're here 🎉" → say "Attendance Recorded"
- Not bureaucratic: avoid "Submit attendance record" → say "Scan Now"

---

## Visual foundations

### Feeling to aim for
- As trustworthy as a boarding-pass scan at airport security
- As satisfying as a payment confirmation
- As easy as a hotel key card

### Colors — two halves
The palette splits cleanly into two roles:

**Brand / structure:** `Primary Blue #1B3F7A` + `Accent Teal #0EA5A0`. Blue is the institutional anchor (headers, nav, primary actions); Teal is the "active / verified / live" accent. They're used sparingly — most of the interface is white cards on a near-white surface.

**Semantic / status:** `Success Green #16A34A`, `Warning Amber #D97706`, `Danger Red #DC2626`. These only ever appear on status indicators — badges, pills, verification checks, error banners. Never as decorative accents, never on CTAs. This keeps the green = verified contract unmistakable.

**Neutrals** are a cool-slate ramp — `#F8FAFC` surface → `#E2E8F0` borders → `#64748B` secondary text → `#1E293B` primary text. No pure-black (`#000`) anywhere — `#0F172A` is the darkest token. No warm grays.

### Typography
- **Display (headings, section titles):** `Sora` — geometric, slightly technical, with a single-story `a`. Weights 500/600/700.
- **Body / UI:** `Inter` — the workhorse for labels, body, table rows, buttons. Weights 400/500/600.
- **Monospace (codes, IDs, timestamps):** `JetBrains Mono` — used for session codes, student IDs, verification scores, countdown timers.

Two typefaces in layout at once max. Mono is always a tertiary accent, never running copy.

### Spacing & rhythm
4px base grid. Standard spacing scale: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`. Component padding lands on `12 · 16 · 24`.

### Corner radii
- `12px` — cards, modals, sheets
- `8px` — buttons, inputs sharing a row
- `6px` — small inputs, chips, badges
- `999px` — pills (status pills, segmented tabs, avatar circles)

### Shadows / elevation
Two elevation levels, both soft:
- **Level 1 (resting cards):** `0 1px 2px rgba(15, 23, 42, 0.04), 0 2px 8px rgba(15, 23, 42, 0.06)`
- **Level 2 (modals, popovers):** `0 8px 24px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)`

No colored/glow shadows anywhere in base UI. The only exception is the **LIVE-session card glow** — a 2px teal ring + subtle teal shadow that pulses during an active session.

### Borders
1px solid `#E2E8F0` is the default divider. Borders > fills for separation — we don't rely on background tints to chunk content.

### Backgrounds & imagery
- Page backgrounds are always `#F8FAFC` (light) or `#0F172A` (dark).
- No photography in the UI itself. Classroom photos only appear as small thumbnails on Admin's Classroom cards.
- No patterns, no illustrations, no gradients in functional UI.
- **One gradient exception:** the web Login page uses a very subtle blue→teal diagonal wash behind the centered card. It's the one moment of brand warmth.

### Animation
- **Easing:** `cubic-bezier(0.2, 0.8, 0.2, 1)` for enter/position changes; `ease-in-out` for opacity fades; `linear` for countdown bars.
- **Duration:** 150ms for hovers, 220ms for sheet/modal, 400ms for success confirmation checkmarks.
- **No bounces** — this is institutional software, not playful. The one exception is the final "attendance recorded" checkmark, which uses a subtle scale-up (1.0 → 1.08 → 1.0).
- **Soundwave animation** on the student attendance screen is a continuous 1.6s loop of animated bars — critical feedback that the mic is active.
- **QR countdown bar** ticks down smoothly in 10s. When <3s remain, the bar turns amber.

### Interactive states
- **Hover (buttons):** primary darkens 8% via `color-mix`. Secondary gets `background: #F1F5F9`. No scale transforms.
- **Press (buttons):** scales to `0.98` + darkens 12%. 80ms.
- **Focus ring:** `2px solid #0EA5A0` with `2px` offset — the teal accent doubles as focus. Never a browser-default blue ring.
- **Disabled:** 40% opacity + `cursor: not-allowed`. No greyed-out fill.

### Transparency & blur
- Used only for **modal backdrops** — `rgba(15, 23, 42, 0.4)` + `backdrop-filter: blur(4px)`.
- Full-screen QR mode has **no backdrop** — it's opaque white for maximum scan contrast.

### Layout rules
- **Mobile:** single column, 16px gutters, fixed bottom nav (64px tall).
- **Web dashboards:** fixed 240px sidebar on the left, content takes remaining width with a 32px page gutter. Max content width 1440px centered.
- **RTL:** all layouts must mirror cleanly for Arabic. Icons keep their meaning (check, X), directional arrows flip.

### Cards
- `12px` radius
- 1px `#E2E8F0` border
- Level-1 shadow
- `24px` padding (desktop) / `16px` (mobile)
- White background (`#FFFFFF`)
- No header divider line unless the card has >3 distinct sections

---

## Iconography

**Primary icon set:** **Lucide** (`lucide.dev`), 1.75px stroke weight, 20px or 24px sizes. Linked from CDN; no icon font is bundled. Lucide was chosen because:
- Stroke weight matches Inter/Sora's tonal weight
- Consistent 24×24 grid
- Has every glyph this product needs (qr-code, scan-line, radio, shield-check, mic, users, calendar, bar-chart-3, download, upload-cloud, log-out)

**Functional emoji** (✅ ❌ ⚡ 🎤) are used inline with text in status messages and verification badges — the brief calls for them explicitly and they read instantly. They are never mixed with Lucide glyphs in the same row.

**Unicode glyphs** used as UI furniture: `→` for inline links, `·` for separators, `%` for rates. No ornamental unicode (no `✦`, no `◆`).

**No custom illustrations or spot art.** SmartAttend is a utility — every icon earns its place by carrying meaning.

**Logo:** `assets/logo.svg` — a shield-outline containing a QR-corner mark with three radiating soundwave arcs above. Ties the two verification methods (QR + sound) into one mark. Full-color variant uses Primary Blue outline + Accent Teal soundwaves.

---
## Index

| File / folder | What's inside |
|---|---|
| `colors_and_type.css` | All design tokens — colors, typography, spacing, radii, shadows, motion |
| `assets/logo.svg` | Primary mark (shield + QR + soundwave) |
| `assets/logo-horizontal.svg` | Horizontal lockup with wordmark |
| `preview/` | 16 design-system specimen cards (rendered in the Design System tab) |
| `ui_kits/student_mobile/` | Android student app — Login, Home, Attendance (5 states), History, Profile |
| `ui_kits/teacher_web/` | Teacher dashboard — Login, My Groups, Active Session, Fullscreen QR, History |
| `ui_kits/admin_web/` | Admin dashboard — Dashboard, Users, Import wizard |
| `SKILL.md` | Skill manifest (cross-compatible w/ Claude Code) |

## Font substitutions

Sora, Inter, and JetBrains Mono are all loaded from Google Fonts via `@import` in `colors_and_type.css`. No local font files are bundled — if you're deploying offline or to a region that blocks Google Fonts, download the woff2s and self-host. These are the exact families the brief specified, no substitutions.


