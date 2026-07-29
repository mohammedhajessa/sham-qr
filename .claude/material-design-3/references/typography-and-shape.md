# M3 Typography & Shape Reference

## Full Type Scale

| Role | Size | Line-height | Weight | Tracking | Usage |
|---|---|---|---|---|---|
| display-large | 57sp / 3.5625rem | 64sp / 4rem | 400 | -0.25px | Hero text |
| display-medium | 45sp / 2.8125rem | 52sp / 3.25rem | 400 | 0 | Large headlines |
| display-small | 36sp / 2.25rem | 44sp / 2.75rem | 400 | 0 | Subhero |
| headline-large | 32sp / 2rem | 40sp / 2.5rem | 400 | 0 | Section headers |
| headline-medium | 28sp / 1.75rem | 36sp / 2.25rem | 400 | 0 | Card headers |
| headline-small | 24sp / 1.5rem | 32sp / 2rem | 400 | 0 | Dialog titles |
| title-large | 22sp / 1.375rem | 28sp / 1.75rem | 400 | 0 | App bar title |
| title-medium | 16sp / 1rem | 24sp / 1.5rem | 500 | 0.15px | List title |
| title-small | 14sp / 0.875rem | 20sp / 1.25rem | 500 | 0.1px | Subtitle |
| body-large | 16sp / 1rem | 24sp / 1.5rem | 400 | 0.5px | Primary body text |
| body-medium | 14sp / 0.875rem | 20sp / 1.25rem | 400 | 0.25px | Secondary body |
| body-small | 12sp / 0.75rem | 16sp / 1rem | 400 | 0.4px | Caption |
| label-large | 14sp / 0.875rem | 20sp / 1.25rem | 500 | 0.1px | Button labels |
| label-medium | 12sp / 0.75rem | 16sp / 1rem | 500 | 0.5px | Chip labels |
| label-small | 11sp / 0.6875rem | 16sp / 1rem | 500 | 0.5px | Tooltip text |

## Roboto Flex (Variable Font) — M3 Expressive

```html
<link href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,75..125,100..900&display=swap" rel="stylesheet">
```

Variable axes for expressive typography:
- `font-weight`: 100–900
- `font-width`: 75–125 (`font-stretch`)
- `optical-size`: 8–144pt (`font-optical-sizing: auto`)

```css
.display-expressive {
  font-family: 'Roboto Flex', sans-serif;
  font-variation-settings: 'wdth' 110, 'opsz' 32;
  font-weight: 700;
}
```

---

## Shape System — Full Reference

### Shape Scale

| Token | Value | Used for |
|---|---|---|
| corner-none | 0px | No rounding (table cells) |
| corner-extra-small | 4px | Tooltips, small chips |
| corner-extra-small-top | 4px top only | Menu tops |
| corner-small | 8px | Filled text fields, menus |
| corner-medium | 12px | Cards, dialogs |
| corner-large | 16px | FAB, navigation rail |
| corner-large-end | 16px end only | Navigation rail items |
| corner-extra-large | 28px | Large FAB, bottom sheets |
| corner-extra-large-top | 28px top only | Bottom sheet handle |
| corner-full | 9999px | Buttons, chips, badges |

### Component Shape Map

| Component | Shape |
|---|---|
| Badge | Full |
| Button (all) | Full |
| Chip (all) | Small |
| Card (filled, outlined, elevated) | Medium |
| Dialog | Extra-large |
| Divider | None |
| FAB (small) | Medium |
| FAB (regular) | Large |
| FAB (large) | Extra-large |
| FAB (extended) | Full |
| Menu | Extra-small |
| Navigation Bar | None |
| Navigation Drawer | Large (end side) |
| Navigation Rail | None |
| Progress (linear) | None |
| Progress (circular) | Full |
| Search bar | Full |
| Slider | Full (thumb) |
| Snackbar | Extra-small |
| Switch | Full |
| Text field (filled) | Extra-small (top) |
| Text field (outlined) | Extra-small |
| Tooltip (plain) | Extra-small |
| Tooltip (rich) | Medium |
| Top App Bar | None |
| Bottom Sheet | Extra-large (top) |

---

## M3 Expressive — Shape Morphing

M3 Expressive (2025) adds shape morphing between corner radii on state changes:

```css
/* Shape morph: card → dialog */
.md-card {
  border-radius: var(--md-sys-shape-corner-medium);
  transition: border-radius var(--md-sys-motion-duration-long1)
    var(--md-sys-motion-easing-emphasized);
}
.md-card.expanded {
  border-radius: var(--md-sys-shape-corner-extra-large);
}

/* Emphasized easing for expressive transitions */
@keyframes morph-in {
  from {
    border-radius: var(--md-sys-shape-corner-small);
    transform: scale(0.85);
    opacity: 0;
  }
  to {
    border-radius: var(--md-sys-shape-corner-extra-large);
    transform: scale(1);
    opacity: 1;
  }
}
.dialog-enter {
  animation: morph-in 400ms cubic-bezier(0.2, 0, 0, 1) forwards;
}
```

---

## Type in M3 Expressive

Expressive uses **size + weight contrast** more aggressively:

```css
/* Expressive hero: large + bold display, light body */
.hero-expressive {
  font: 700 4rem/1.1 'Roboto Flex', sans-serif;
  font-variation-settings: 'wdth' 105;
  letter-spacing: -0.02em;
}
.hero-body {
  font: 300 1.125rem/1.6 'Roboto', sans-serif;
  letter-spacing: 0.02em;
}
```
