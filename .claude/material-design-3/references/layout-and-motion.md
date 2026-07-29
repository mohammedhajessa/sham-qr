# M3 Layout & Motion Reference

## Spacing Scale

M3 uses multiples of **4dp** for spacing:

| Token | Value | Usage |
|---|---|---|
| 2dp | 0.125rem | Tight icon padding |
| 4dp | 0.25rem | Intra-component |
| 8dp | 0.5rem | Between related items |
| 12dp | 0.75rem | Compact padding |
| 16dp | 1rem | Default component padding |
| 24dp | 1.5rem | Section spacing |
| 32dp | 2rem | Card gap |
| 48dp | 3rem | Section margin |
| 64dp | 4rem | Hero spacing |

---

## Responsive Grid

M3 uses a **12-column adaptive grid** that collapses to 4 (compact) or 8 (medium):

```css
.md-grid {
  display: grid;
  padding: 0 1rem;
  gap: 1rem; /* 16dp gutter */
  grid-template-columns: repeat(4, 1fr); /* compact */
}
@media (min-width: 600px) {
  .md-grid {
    padding: 0 1.5rem;
    gap: 1.5rem;
    grid-template-columns: repeat(8, 1fr); /* medium */
  }
}
@media (min-width: 840px) {
  .md-grid {
    padding: 0 1.5rem;
    gap: 1.5rem;
    grid-template-columns: repeat(12, 1fr); /* expanded */
  }
}

/* Span helpers */
.col-span-1 { grid-column: span 1; }
.col-span-2 { grid-column: span 2; }
.col-span-4 { grid-column: span 4; }
.col-span-6 { grid-column: span 6; }
.col-span-8 { grid-column: span 8; }
.col-span-12 { grid-column: span 12; }
```

---

## Navigation Rail (Medium breakpoint)

```html
<nav class="md-nav-rail" aria-label="Main navigation">
  <button class="md-fab md-fab--small" aria-label="Compose">
    <span class="material-symbols-rounded">edit</span>
  </button>
  <div class="md-nav-rail__items">
    <a class="md-nav-rail__item active" href="#" aria-current="page">
      <span class="md-nav-rail__indicator">
        <span class="material-symbols-rounded">home</span>
      </span>
      <span class="md-nav-rail__label">Home</span>
    </a>
  </div>
</nav>
```

```css
.md-nav-rail {
  display: flex; flex-direction: column; align-items: center;
  width: 5rem; min-height: 100vh;
  background: var(--md-sys-color-surface-container);
  padding: 1.25rem 0;
  gap: 0.5rem;
}
.md-nav-rail__items { display: flex; flex-direction: column; gap: 0.25rem; width: 100%; align-items: center; }
.md-nav-rail__item {
  display: flex; flex-direction: column; align-items: center; gap: 0.25rem;
  text-decoration: none; width: 100%; padding: 0.25rem 0;
}
.md-nav-rail__indicator {
  width: 3.5rem; height: 2rem; border-radius: var(--md-sys-shape-corner-full);
  display: flex; align-items: center; justify-content: center;
  color: var(--md-sys-color-on-surface-variant);
  transition: background 0.2s, color 0.2s;
}
.md-nav-rail__item.active .md-nav-rail__indicator {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
.md-nav-rail__label {
  font: var(--md-sys-typescale-label-medium);
  color: var(--md-sys-color-on-surface-variant);
}
.md-nav-rail__item.active .md-nav-rail__label { color: var(--md-sys-color-on-surface); }
```

---

## Navigation Drawer (Expanded)

```html
<nav class="md-nav-drawer">
  <div class="md-nav-drawer__header">
    <h2 class="md-nav-drawer__title">App Name</h2>
    <p class="md-nav-drawer__subtitle">user@example.com</p>
  </div>
  <div class="md-nav-drawer__section">
    <span class="md-nav-drawer__section-label">Section</span>
    <a class="md-nav-drawer__item active" href="#">
      <span class="material-symbols-rounded">home</span> Home
      <span class="md-nav-drawer__badge">24</span>
    </a>
    <a class="md-nav-drawer__item" href="#">
      <span class="material-symbols-rounded">bookmark</span> Starred
    </a>
  </div>
</nav>
```

```css
.md-nav-drawer {
  width: 22.5rem; min-height: 100vh;
  background: var(--md-sys-color-surface-container-low);
  padding: 0 0.75rem;
  border-radius: 0 var(--md-sys-shape-corner-large) var(--md-sys-shape-corner-large) 0;
}
.md-nav-drawer__header { padding: 1.75rem 1rem 1.25rem; }
.md-nav-drawer__title { font: var(--md-sys-typescale-title-small); color: var(--md-sys-color-on-surface-variant); }
.md-nav-drawer__section-label {
  font: var(--md-sys-typescale-title-small);
  color: var(--md-sys-color-on-surface-variant);
  padding: 1rem 1rem 0.25rem;
  display: block;
}
.md-nav-drawer__item {
  display: flex; align-items: center; gap: 0.75rem;
  height: 3.5rem; padding: 0 1rem;
  border-radius: var(--md-sys-shape-corner-full);
  text-decoration: none;
  font: var(--md-sys-typescale-label-large);
  color: var(--md-sys-color-on-surface-variant);
  transition: background 0.2s;
}
.md-nav-drawer__item.active {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
.md-nav-drawer__badge {
  margin-left: auto; font: var(--md-sys-typescale-label-large);
}
```

---

## M3 Motion System

### Duration Tokens

| Token | ms | Usage |
|---|---|---|
| short1 | 50ms | Micro interactions (icon toggle) |
| short2 | 100ms | Small element transitions |
| short3 | 150ms | Checkbox, switch |
| short4 | 200ms | Fade in/out |
| medium1 | 250ms | Cards, chips hover |
| medium2 | 300ms | Small component enter/exit |
| medium3 | 350ms | Medium component enter/exit |
| medium4 | 400ms | Standard enter/exit |
| long1 | 450ms | Large component, FAB enter |
| long2 | 500ms | Bottom sheet |
| long3 | 550ms | Navigation transition |
| long4 | 600ms | Full screen transition |
| extra-long1–4 | 700–1000ms | Complex, dramatic transitions |

### Easing Tokens

```css
:root {
  /* Standard — most UI state changes */
  --md-sys-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
  /* Standard Decelerate — elements entering the screen */
  --md-sys-motion-easing-standard-decelerate: cubic-bezier(0, 0, 0, 1);
  /* Standard Accelerate — elements exiting the screen */
  --md-sys-motion-easing-standard-accelerate: cubic-bezier(0.3, 0, 1, 1);
  /* Emphasized — expressive, high attention transitions */
  --md-sys-motion-easing-emphasized: cubic-bezier(0.2, 0, 0, 1);
  /* Emphasized Decelerate — elements entering with emphasis */
  --md-sys-motion-easing-emphasized-decelerate: cubic-bezier(0.05, 0.7, 0.1, 1);
  /* Emphasized Accelerate — elements exiting with emphasis */
  --md-sys-motion-easing-emphasized-accelerate: cubic-bezier(0.3, 0, 0.8, 0.15);
  /* Legacy spring-like */
  --md-sys-motion-easing-linear: linear;
}
```

---

## Container Transform (Hero Animation)

M3 Expressive's signature transition — element expands into a full-screen view:

```css
/* Source element */
.md-card--transformable {
  cursor: pointer;
  transition:
    border-radius 400ms var(--md-sys-motion-easing-emphasized),
    transform 400ms var(--md-sys-motion-easing-emphasized-decelerate),
    opacity 200ms;
}

/* Full-screen destination */
.md-container-transform {
  position: fixed; inset: 0; z-index: 100;
  background: var(--md-sys-color-surface);
  border-radius: 0;
  animation: container-expand 400ms var(--md-sys-motion-easing-emphasized-decelerate) forwards;
}
@keyframes container-expand {
  from { border-radius: var(--md-sys-shape-corner-medium); transform: scale(0.8); opacity: 0; }
  to { border-radius: 0; transform: scale(1); opacity: 1; }
}
```

---

## Shared Axis Transition

```css
/* Forward (Z-axis slide in) */
@keyframes shared-axis-enter {
  from { opacity: 0; transform: translateX(30px) scale(0.94); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}
@keyframes shared-axis-exit {
  from { opacity: 1; transform: translateX(0) scale(1); }
  to { opacity: 0; transform: translateX(-30px) scale(0.94); }
}
.page-enter { animation: shared-axis-enter 300ms var(--md-sys-motion-easing-emphasized-decelerate); }
.page-exit { animation: shared-axis-exit 300ms var(--md-sys-motion-easing-emphasized-accelerate); }
```

---

## Bottom Sheet

```html
<div class="md-bottom-sheet-scrim">
  <div class="md-bottom-sheet" role="dialog">
    <div class="md-bottom-sheet__handle" aria-hidden="true"></div>
    <div class="md-bottom-sheet__content">
      <!-- Content here -->
    </div>
  </div>
</div>
```

```css
.md-bottom-sheet-scrim {
  position: fixed; inset: 0; background: rgba(0,0,0,0.32); z-index: 50;
  display: flex; align-items: flex-end;
}
.md-bottom-sheet {
  background: var(--md-sys-color-surface-container-low);
  border-radius: var(--md-sys-shape-corner-extra-large) var(--md-sys-shape-corner-extra-large) 0 0;
  width: 100%; padding: 0.75rem 1rem 1rem;
  max-height: 90vh; overflow-y: auto;
  animation: sheet-up 300ms var(--md-sys-motion-easing-emphasized-decelerate);
}
.md-bottom-sheet__handle {
  width: 2rem; height: 0.25rem;
  background: var(--md-sys-color-on-surface-variant);
  border-radius: var(--md-sys-shape-corner-full);
  opacity: 0.4; margin: 0 auto 1rem;
}
@keyframes sheet-up {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}
```
