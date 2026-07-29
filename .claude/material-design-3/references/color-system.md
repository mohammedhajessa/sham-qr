# M3 Color System Reference

## Color Roles — Full Table

M3 has 30 color roles grouped in 6 families:

| Role | Light | Dark | Usage |
|---|---|---|---|
| primary | #6750A4 | #D0BCFF | Key actions, prominent components |
| on-primary | #FFFFFF | #381E72 | Content on primary |
| primary-container | #EADDFF | #4F378B | Prominent buttons, tonal surfaces |
| on-primary-container | #21005D | #EADDFF | Content on primary-container |
| secondary | #625B71 | #CCC2DC | Alternative actions |
| on-secondary | #FFFFFF | #332D41 | Content on secondary |
| secondary-container | #E8DEF8 | #4A4458 | Highlighted secondary elements |
| on-secondary-container | #1D192B | #E8DEF8 | Content on secondary-container |
| tertiary | #7D5260 | #EFB8C8 | Accent, contrasting highlights |
| on-tertiary | #FFFFFF | #492532 | Content on tertiary |
| tertiary-container | #FFD8E4 | #633B48 | Tertiary tonal surface |
| on-tertiary-container | #31111D | #FFD8E4 | Content on tertiary-container |
| error | #B3261E | #F2B8B5 | Error states |
| on-error | #FFFFFF | #601410 | Content on error |
| error-container | #F9DEDC | #8C1D18 | Error tonal surface |
| on-error-container | #410E0B | #F9DEDC | Content on error-container |
| surface | #FFFBFE | #141218 | Main background |
| on-surface | #1C1B1F | #E6E1E5 | Primary text/icons |
| surface-variant | #E7E0EC | #49454F | Alternative surface |
| on-surface-variant | #49454F | #CAC4D0 | Secondary text/icons |
| surface-container-lowest | #FFFFFF | #0F0D13 | Very receded surface |
| surface-container-low | #F7F2FA | #1D1B20 | Slightly receded surface |
| surface-container | #F3EDF7 | #211F26 | Default container |
| surface-container-high | #ECE6F0 | #2B2930 | Elevated container |
| surface-container-highest | #E6E0E9 | #36343B | Most elevated container |
| outline | #79747E | #938F99 | Borders, dividers |
| outline-variant | #CAC4D0 | #49454F | Subtle borders |
| inverse-surface | #313033 | #E6E1E5 | Inverse containers (snackbar) |
| inverse-on-surface | #F4EFF4 | #313033 | Content on inverse |
| inverse-primary | #D0BCFF | #6750A4 | Links on inverse surfaces |
| scrim | #000000 | #000000 | Modal overlays (opacity 0.32) |

---

## Tonal Palette

Each color has 13 tones (0–100). Only specific tones are used as color roles:

```
Tone 0   = pure black
Tone 10  = on-primary (dark mode: primary)
Tone 20  = on-primary (dark mode: primary-container)
Tone 30  = primary-container (dark mode)
Tone 40  = primary (light mode)
Tone 80  = primary (dark mode) / primary-container light
Tone 90  = primary-container (light mode)
Tone 95  = surface-variant-ish
Tone 99  = surface light
Tone 100 = pure white
```

---

## Dynamic Color (CSS-Only Approach)

For browser-based dynamic color, use CSS `color-mix()` and `@property`:

```css
/* Seed color from user/brand */
:root {
  --md-source: #6750A4; /* your seed color */
}

/* Or generate from image using Canvas API */
async function extractSeedColor(imageEl) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = imageEl.naturalWidth;
  canvas.height = imageEl.naturalHeight;
  ctx.drawImage(imageEl, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  // Find dominant color (simplified)
  let r=0, g=0, b=0, count=0;
  for(let i=0; i<data.length; i+=16) {
    r+=data[i]; g+=data[i+1]; b+=data[i+2]; count++;
  }
  return `rgb(${r/count|0},${g/count|0},${b/count|0})`;
}
```

## Dynamic Color with @material/material-color-utilities

```bash
npm install @material/material-color-utilities
```

```javascript
import { argbFromHex, themeFromSourceColor, applyTheme } from "@material/material-color-utilities";

const theme = themeFromSourceColor(argbFromHex('#6750A4'));
applyTheme(theme, { target: document.body, dark: false });
// Automatically sets all --md-sys-color-* CSS variables
```

---

## Color Usage Rules

- **primary**: Most important action (1 per screen max)
- **secondary**: Supporting actions, filtering chips
- **tertiary**: Accents, complementary highlights
- **surface + containers**: Backgrounds — use the 5 container tones to create depth
- **on-X**: Always pair with parent (`on-primary` text ON `primary` background)
- **error**: Only for genuine error states, NOT warnings
- **outline-variant**: Subtle separators; `outline` for input borders, dividers

### ⚠ Contrast Requirements (WCAG 2.1 AA)

| Text size | Min contrast |
|---|---|
| Normal text (< 18pt) | 4.5:1 |
| Large text (≥ 18pt bold, ≥ 24pt) | 3:1 |
| UI components, icons | 3:1 |

M3 default token pairs always meet AA — only override if you re-verify contrast.
