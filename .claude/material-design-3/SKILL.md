---
name: material-design-3
description: >
  Implement Google's Material Design 3 (M3 / Material You) design system in web projects.
  Use this skill whenever the user mentions Material Design, M3, Material You, Material 3,
  Google's design system, or asks to build UI with MD3 components, tokens, dynamic color,
  or Material-style interfaces in HTML/CSS, React, Angular, or Vue. Also trigger for:
  building dashboards, forms, cards, navigation bars, FABs, chips, dialogs, or any
  component that should follow M3 specs. Trigger even when user says "make it look like
  Google's style" or "Material design" without explicitly saying M3.
---

# Material Design 3 (M3 / Material You) Skill

Build beautiful, accessible, adaptive UIs using Google's latest design system.

## Quick Reference

- **Spec site**: https://m3.material.io
- **Theme Builder**: https://material-foundation.github.io/material-theme-builder/
- **M3 Expressive**: Latest update (May 2025) — new motion, shape morphing, expressive type

---

## Step 1 — Clarify Platform & Framework

Before generating code, determine:
| Question | Options |
|---|---|
| Framework | Plain HTML/CSS, React, Angular, Vue |
| Theming | Static color, Dynamic Color (system palette), brand palette |
| Dark mode | Required / optional / not needed |
| M3 Expressive | Include new motion & shape morphing? |

If not specified, default to **React + Tailwind-compatible CSS custom properties**.

---

## Step 2 — Set Up the Token Foundation

M3 uses a **3-tier token system**:

```
Reference tokens → System tokens → Component tokens
(raw values)       (semantic roles)  (component-specific)
```

### Always define CSS custom properties first:

```css
:root {
  /* === COLOR SYSTEM === */
  /* Primary tonal palette */
  --md-sys-color-primary: #6750A4;
  --md-sys-color-on-primary: #FFFFFF;
  --md-sys-color-primary-container: #EADDFF;
  --md-sys-color-on-primary-container: #21005D;

  /* Secondary */
  --md-sys-color-secondary: #625B71;
  --md-sys-color-on-secondary: #FFFFFF;
  --md-sys-color-secondary-container: #E8DEF8;
  --md-sys-color-on-secondary-container: #1D192B;

  /* Tertiary */
  --md-sys-color-tertiary: #7D5260;
  --md-sys-color-on-tertiary: #FFFFFF;
  --md-sys-color-tertiary-container: #FFD8E4;
  --md-sys-color-on-tertiary-container: #31111D;

  /* Error */
  --md-sys-color-error: #B3261E;
  --md-sys-color-on-error: #FFFFFF;
  --md-sys-color-error-container: #F9DEDC;
  --md-sys-color-on-error-container: #410E0B;

  /* Surface / Background */
  --md-sys-color-surface: #FFFBFE;
  --md-sys-color-on-surface: #1C1B1F;
  --md-sys-color-surface-variant: #E7E0EC;
  --md-sys-color-on-surface-variant: #49454F;
  --md-sys-color-surface-container-lowest: #FFFFFF;
  --md-sys-color-surface-container-low: #F7F2FA;
  --md-sys-color-surface-container: #F3EDF7;
  --md-sys-color-surface-container-high: #ECE6F0;
  --md-sys-color-surface-container-highest: #E6E0E9;
  --md-sys-color-background: #FFFBFE;
  --md-sys-color-on-background: #1C1B1F;

  /* Outline */
  --md-sys-color-outline: #79747E;
  --md-sys-color-outline-variant: #CAC4D0;

  /* Inverse */
  --md-sys-color-inverse-surface: #313033;
  --md-sys-color-inverse-on-surface: #F4EFF4;
  --md-sys-color-inverse-primary: #D0BCFF;

  /* === SHAPE SYSTEM === */
  --md-sys-shape-corner-none: 0px;
  --md-sys-shape-corner-extra-small: 4px;
  --md-sys-shape-corner-small: 8px;
  --md-sys-shape-corner-medium: 12px;
  --md-sys-shape-corner-large: 16px;
  --md-sys-shape-corner-extra-large: 28px;
  --md-sys-shape-corner-full: 9999px;

  /* === ELEVATION (shadows) === */
  --md-sys-elevation-level0: none;
  --md-sys-elevation-level1: 0px 1px 2px rgba(0,0,0,0.3), 0px 1px 3px 1px rgba(0,0,0,0.15);
  --md-sys-elevation-level2: 0px 1px 2px rgba(0,0,0,0.3), 0px 2px 6px 2px rgba(0,0,0,0.15);
  --md-sys-elevation-level3: 0px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px rgba(0,0,0,0.3);
  --md-sys-elevation-level4: 0px 6px 10px 4px rgba(0,0,0,0.15), 0px 2px 3px rgba(0,0,0,0.3);
  --md-sys-elevation-level5: 0px 8px 12px 6px rgba(0,0,0,0.15), 0px 4px 4px rgba(0,0,0,0.3);

  /* === MOTION === */
  --md-sys-motion-duration-short1: 50ms;
  --md-sys-motion-duration-short2: 100ms;
  --md-sys-motion-duration-medium1: 200ms;
  --md-sys-motion-duration-medium2: 300ms;
  --md-sys-motion-duration-long1: 450ms;
  --md-sys-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --md-sys-motion-easing-decelerate: cubic-bezier(0, 0, 0, 1);
  --md-sys-motion-easing-accelerate: cubic-bezier(0.3, 0, 1, 1);
}

/* === DARK THEME === */
[data-theme="dark"], .dark {
  --md-sys-color-primary: #D0BCFF;
  --md-sys-color-on-primary: #381E72;
  --md-sys-color-primary-container: #4F378B;
  --md-sys-color-on-primary-container: #EADDFF;
  --md-sys-color-secondary: #CCC2DC;
  --md-sys-color-on-secondary: #332D41;
  --md-sys-color-secondary-container: #4A4458;
  --md-sys-color-on-secondary-container: #E8DEF8;
  --md-sys-color-surface: #141218;
  --md-sys-color-on-surface: #E6E1E5;
  --md-sys-color-surface-container: #211F26;
  --md-sys-color-surface-container-high: #2B2930;
  --md-sys-color-background: #141218;
  --md-sys-color-on-background: #E6E1E5;
  --md-sys-color-outline: #938F99;
  --md-sys-color-outline-variant: #49454F;
}
```

> **Read** `references/color-system.md` for: Dynamic Color implementation, brand palette generation, full tonal palette tables, and color role usage rules.

> **Read** `references/typography-and-shape.md` for: full type scale tokens, Roboto Flex setup, M3 Expressive shape morphing.

---

## Step 3 — Typography Setup

Always import **Roboto** (brand) + **Roboto Mono** (code):

```html
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&family=Roboto+Mono&display=swap" rel="stylesheet">
```

### Type Scale (CSS tokens):

```css
:root {
  /* Display */
  --md-sys-typescale-display-large: 500 3.5625rem/4rem 'Roboto', sans-serif;
  --md-sys-typescale-display-medium: 400 2.8125rem/3.25rem 'Roboto', sans-serif;
  --md-sys-typescale-display-small: 400 2.25rem/2.75rem 'Roboto', sans-serif;
  /* Headline */
  --md-sys-typescale-headline-large: 400 2rem/2.5rem 'Roboto', sans-serif;
  --md-sys-typescale-headline-medium: 400 1.75rem/2.25rem 'Roboto', sans-serif;
  --md-sys-typescale-headline-small: 400 1.5rem/2rem 'Roboto', sans-serif;
  /* Title */
  --md-sys-typescale-title-large: 400 1.375rem/1.75rem 'Roboto', sans-serif;
  --md-sys-typescale-title-medium: 500 1rem/1.5rem 'Roboto', sans-serif;
  --md-sys-typescale-title-small: 500 0.875rem/1.25rem 'Roboto', sans-serif;
  /* Body */
  --md-sys-typescale-body-large: 400 1rem/1.5rem 'Roboto', sans-serif;
  --md-sys-typescale-body-medium: 400 0.875rem/1.25rem 'Roboto', sans-serif;
  --md-sys-typescale-body-small: 400 0.75rem/1rem 'Roboto', sans-serif;
  /* Label */
  --md-sys-typescale-label-large: 500 0.875rem/1.25rem 'Roboto', sans-serif;
  --md-sys-typescale-label-medium: 500 0.75rem/1rem 'Roboto', sans-serif;
  --md-sys-typescale-label-small: 500 0.6875rem/1rem 'Roboto', sans-serif;
}
```

---

## Step 4 — Core Component Patterns

### Buttons

```css
/* Filled Button */
.md-btn-filled {
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  border-radius: var(--md-sys-shape-corner-full);
  padding: 0.625rem 1.5rem;
  font: var(--md-sys-typescale-label-large);
  border: none;
  cursor: pointer;
  height: 2.5rem;
  transition: box-shadow var(--md-sys-motion-duration-medium1) var(--md-sys-motion-easing-standard);
}
.md-btn-filled:hover { box-shadow: var(--md-sys-elevation-level1); filter: brightness(0.92); }
.md-btn-filled:active { filter: brightness(0.88); }

/* Outlined Button */
.md-btn-outlined {
  background: transparent;
  color: var(--md-sys-color-primary);
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-full);
  padding: 0.625rem 1.5rem;
  font: var(--md-sys-typescale-label-large);
  cursor: pointer; height: 2.5rem;
}

/* Text Button */
.md-btn-text {
  background: transparent; border: none;
  color: var(--md-sys-color-primary);
  border-radius: var(--md-sys-shape-corner-full);
  padding: 0.625rem 0.75rem;
  font: var(--md-sys-typescale-label-large);
  cursor: pointer;
}

/* Tonal Button */
.md-btn-tonal {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  border-radius: var(--md-sys-shape-corner-full);
  padding: 0.625rem 1.5rem;
  font: var(--md-sys-typescale-label-large);
  border: none; cursor: pointer; height: 2.5rem;
}
```

### Cards

```css
.md-card {
  background: var(--md-sys-color-surface-container-low);
  border-radius: var(--md-sys-shape-corner-medium);
  padding: 1rem;
  box-shadow: var(--md-sys-elevation-level1);
  transition: box-shadow var(--md-sys-motion-duration-medium1) var(--md-sys-motion-easing-standard);
}
.md-card:hover { box-shadow: var(--md-sys-elevation-level2); }

/* Filled Card */
.md-card-filled { background: var(--md-sys-color-surface-container-highest); box-shadow: none; }

/* Outlined Card */
.md-card-outlined { background: var(--md-sys-color-surface); border: 1px solid var(--md-sys-color-outline-variant); box-shadow: none; }
```

### FAB (Floating Action Button)

```css
.md-fab {
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  border-radius: var(--md-sys-shape-corner-large);
  width: 3.5rem; height: 3.5rem;
  display: flex; align-items: center; justify-content: center;
  box-shadow: var(--md-sys-elevation-level3);
  border: none; cursor: pointer;
  transition: box-shadow var(--md-sys-motion-duration-medium1) var(--md-sys-motion-easing-standard);
}
.md-fab:hover { box-shadow: var(--md-sys-elevation-level4); }
/* Small FAB: border-radius: corner-medium, 2.5rem × 2.5rem */
/* Large FAB: border-radius: corner-extra-large, 6rem × 6rem */
```

### Text Field

```css
.md-text-field {
  position: relative; display: flex; flex-direction: column; gap: 0.25rem;
}
.md-text-field input {
  background: var(--md-sys-color-surface-container-highest);
  border: none; border-bottom: 1px solid var(--md-sys-color-on-surface-variant);
  border-radius: var(--md-sys-shape-corner-extra-small) var(--md-sys-shape-corner-extra-small) 0 0;
  padding: 1rem 1rem 0.25rem;
  color: var(--md-sys-color-on-surface);
  font: var(--md-sys-typescale-body-large);
  height: 3.5rem;
}
.md-text-field input:focus { outline: none; border-bottom: 2px solid var(--md-sys-color-primary); }
.md-text-field label {
  position: absolute; left: 1rem; top: 1rem;
  color: var(--md-sys-color-on-surface-variant);
  font: var(--md-sys-typescale-body-large);
  transition: all 0.15s;
  pointer-events: none;
}
.md-text-field input:focus + label,
.md-text-field input:not(:placeholder-shown) + label {
  top: 0.25rem; font: var(--md-sys-typescale-body-small);
  color: var(--md-sys-color-primary);
}
```

> **Read** `references/components.md` for: Chips, Dialog, Navigation Bar, Navigation Rail, Navigation Drawer, Top App Bar, Bottom Sheet, Snackbar, Progress Indicators, Sliders, Switches, Checkboxes, Radio Buttons, Menus, Tooltips, Badges.

---

## Step 5 — Layout & Navigation

### Breakpoints (M3 Adaptive)

| Breakpoint | Min width | Navigation | Layout |
|---|---|---|---|
| Compact | 0dp | Navigation Bar (bottom) | Single column |
| Medium | 600dp | Navigation Rail (side) | 2 columns |
| Expanded | 840dp | Navigation Drawer | 3+ columns |

```css
/* Responsive navigation */
.nav-bar { display: flex; } /* compact */
.nav-rail { display: none; }
.nav-drawer { display: none; }

@media (min-width: 600px) {
  .nav-bar { display: none; }
  .nav-rail { display: flex; flex-direction: column; }
}
@media (min-width: 840px) {
  .nav-rail { display: none; }
  .nav-drawer { display: flex; }
}
```

> **Read** `references/layout-and-motion.md` for: Grid system, spacing scale, M3 Expressive motion patterns, page transitions, container transforms.

---

## Step 6 — State Layers (Hover/Press/Focus/Disabled)

M3 components communicate interaction via **state layers** — colored overlays at specific opacities:

| State | Opacity |
|---|---|
| Hovered | 8% |
| Focused | 12% |
| Pressed | 12% |
| Dragged | 16% |
| Disabled | 38% (content) / 12% (container) |

```css
/* State layer pattern */
.md-component {
  position: relative;
  overflow: hidden;
}
.md-component::before {
  content: '';
  position: absolute; inset: 0;
  background: var(--md-sys-color-primary);
  opacity: 0;
  transition: opacity var(--md-sys-motion-duration-short2) var(--md-sys-motion-easing-standard);
  border-radius: inherit;
  pointer-events: none;
}
.md-component:hover::before { opacity: 0.08; }
.md-component:focus::before { opacity: 0.12; }
.md-component:active::before { opacity: 0.12; }
```

---

## Step 7 — Ripple Effect

```javascript
function addRipple(element) {
  element.addEventListener('click', (e) => {
    const rect = element.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.style.cssText = `
      position:absolute; border-radius:50%;
      width:${size}px; height:${size}px;
      left:${e.clientX - rect.left - size/2}px;
      top:${e.clientY - rect.top - size/2}px;
      background:currentColor; opacity:0.12;
      transform:scale(0); animation:ripple 400ms ease-out;
      pointer-events:none;
    `;
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
}
```

```css
@keyframes ripple {
  to { transform: scale(2.5); opacity: 0; }
}
```

---

## Step 8 — Accessibility Checklist

- ✅ Color contrast: 4.5:1 for text, 3:1 for large text (WCAG 2.1 AA)
- ✅ All interactive elements have `aria-label` or visible label
- ✅ Focus indicators visible (M3 uses primary color outlines)
- ✅ Disabled state uses 38% opacity, not hidden
- ✅ Touch targets ≥ 48×48dp
- ✅ `prefers-reduced-motion` respected

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## React / MUI Integration

For React projects, prefer **Material UI v6 (MUI)** which implements M3:

```bash
npm install @mui/material @emotion/react @emotion/styled @fontsource/roboto
```

```jsx
import { createTheme, ThemeProvider } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#6750A4' },
    secondary: { main: '#625B71' },
  },
  shape: { borderRadius: 12 },
  typography: { fontFamily: 'Roboto, sans-serif' },
});

export default function App() {
  return <ThemeProvider theme={theme}>{/* content */}</ThemeProvider>;
}
```

---

## Angular Material 3

```bash
ng add @angular/material  # select M3 theme
```

```scss
@use '@angular/material' as mat;
$theme: mat.define-theme((
  color: (theme-type: light, primary: mat.$violet-palette),
  typography: (brand-family: 'Roboto'),
  density: (scale: 0)
));
html { @include mat.all-component-themes($theme); }
```

---

## Common Mistakes to Avoid

| ❌ Wrong | ✅ Correct |
|---|---|
| Hard-coded hex colors | Use `--md-sys-color-*` tokens |
| `border-radius: 50%` for pills | Use `--md-sys-shape-corner-full` |
| `color: gray` for disabled | `opacity: 0.38` on `--md-sys-color-on-surface` |
| Custom shadows | Use `--md-sys-elevation-level*` |
| `font-size: 14px` in components | Use `--md-sys-typescale-*` tokens |
| Only primary color for everything | Use secondary, tertiary, surface containers |
