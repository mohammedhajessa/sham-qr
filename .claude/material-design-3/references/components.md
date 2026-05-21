# M3 Components Reference

## Navigation Bar (Bottom — Compact)

```html
<nav class="md-nav-bar" role="navigation" aria-label="Main">
  <a class="md-nav-item active" href="#" aria-current="page">
    <span class="md-nav-indicator">
      <span class="material-symbols-rounded">home</span>
    </span>
    <span class="md-nav-label">Home</span>
  </a>
  <a class="md-nav-item" href="#">
    <span class="md-nav-indicator">
      <span class="material-symbols-rounded">search</span>
    </span>
    <span class="md-nav-label">Search</span>
  </a>
</nav>
```

```css
.md-nav-bar {
  display: flex; align-items: center; justify-content: space-around;
  background: var(--md-sys-color-surface-container);
  height: 5rem; padding: 0.75rem 0 1rem;
  border-top: 1px solid var(--md-sys-color-outline-variant);
  position: fixed; bottom: 0; left: 0; right: 0;
}
.md-nav-item {
  display: flex; flex-direction: column; align-items: center; gap: 0.25rem;
  text-decoration: none; flex: 1;
}
.md-nav-indicator {
  width: 4rem; height: 2rem; border-radius: var(--md-sys-shape-corner-full);
  display: flex; align-items: center; justify-content: center;
  transition: background var(--md-sys-motion-duration-medium1);
}
.md-nav-item.active .md-nav-indicator {
  background: var(--md-sys-color-secondary-container);
}
.md-nav-label {
  font: var(--md-sys-typescale-label-medium);
  color: var(--md-sys-color-on-surface-variant);
}
.md-nav-item.active .md-nav-label { color: var(--md-sys-color-on-surface); }
```

---

## Top App Bar

```html
<header class="md-top-app-bar">
  <button class="md-icon-btn" aria-label="Menu">
    <span class="material-symbols-rounded">menu</span>
  </button>
  <span class="md-top-app-bar__title">Page Title</span>
  <button class="md-icon-btn" aria-label="Account">
    <span class="material-symbols-rounded">account_circle</span>
  </button>
</header>
```

```css
.md-top-app-bar {
  display: flex; align-items: center; gap: 0.25rem;
  padding: 0 0.25rem; height: 4rem;
  background: var(--md-sys-color-surface);
  border-bottom: 1px solid var(--md-sys-color-surface-container);
  position: sticky; top: 0; z-index: 4;
  transition: box-shadow var(--md-sys-motion-duration-medium1);
}
.md-top-app-bar.scrolled { box-shadow: var(--md-sys-elevation-level2); background: var(--md-sys-color-surface-container); }
.md-top-app-bar__title {
  flex: 1; font: var(--md-sys-typescale-title-large);
  color: var(--md-sys-color-on-surface); padding: 0 0.25rem;
}
.md-icon-btn {
  width: 3rem; height: 3rem; border-radius: 50%;
  border: none; background: transparent;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  color: var(--md-sys-color-on-surface-variant);
  position: relative; overflow: hidden;
}
.md-icon-btn:hover::before {
  content: ''; position: absolute; inset: 0;
  background: currentColor; opacity: 0.08; border-radius: inherit;
}
```

---

## Chips

```html
<!-- Filter Chip -->
<div class="md-chip md-chip--filter" role="button" tabindex="0">
  <span class="material-symbols-rounded md-chip__icon">check</span>
  <span class="md-chip__label">Filter</span>
</div>

<!-- Input Chip -->
<div class="md-chip md-chip--input" role="option" tabindex="0">
  <span class="material-symbols-rounded md-chip__avatar">person</span>
  <span class="md-chip__label">User name</span>
  <button class="md-chip__remove" aria-label="Remove">✕</button>
</div>
```

```css
.md-chip {
  display: inline-flex; align-items: center; gap: 0.5rem;
  height: 2rem; padding: 0 0.75rem;
  border-radius: var(--md-sys-shape-corner-small);
  border: 1px solid var(--md-sys-color-outline);
  background: transparent;
  font: var(--md-sys-typescale-label-large);
  color: var(--md-sys-color-on-surface-variant);
  cursor: pointer; user-select: none;
  transition: background var(--md-sys-motion-duration-short2);
}
.md-chip:hover { background: color-mix(in srgb, var(--md-sys-color-on-surface-variant) 8%, transparent); }
.md-chip--selected, .md-chip--filter.active {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  border-color: transparent;
}
.md-chip__icon { font-size: 1.125rem; }
```

---

## Dialog

```html
<div class="md-dialog-scrim" role="presentation">
  <div class="md-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <div class="md-dialog__icon"><span class="material-symbols-rounded">warning</span></div>
    <h2 class="md-dialog__title" id="dialog-title">Dialog headline</h2>
    <p class="md-dialog__content">Body text supporting the headline goes here.</p>
    <div class="md-dialog__actions">
      <button class="md-btn-text">Cancel</button>
      <button class="md-btn-text">Confirm</button>
    </div>
  </div>
</div>
```

```css
.md-dialog-scrim {
  position: fixed; inset: 0; background: rgba(0,0,0,0.32);
  display: flex; align-items: center; justify-content: center;
  z-index: 50;
}
.md-dialog {
  background: var(--md-sys-color-surface-container-high);
  border-radius: var(--md-sys-shape-corner-extra-large);
  padding: 1.5rem;
  max-width: 35rem; width: calc(100% - 3rem);
  box-shadow: var(--md-sys-elevation-level3);
}
.md-dialog__title {
  font: var(--md-sys-typescale-headline-small);
  color: var(--md-sys-color-on-surface); margin: 1rem 0 0.5rem;
}
.md-dialog__content {
  font: var(--md-sys-typescale-body-medium);
  color: var(--md-sys-color-on-surface-variant); margin-bottom: 1.5rem;
}
.md-dialog__actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
```

---

## Snackbar

```html
<div class="md-snackbar" role="status" aria-live="polite">
  <span class="md-snackbar__message">File saved successfully</span>
  <button class="md-snackbar__action">Undo</button>
</div>
```

```css
.md-snackbar {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--md-sys-color-inverse-surface);
  color: var(--md-sys-color-inverse-on-surface);
  border-radius: var(--md-sys-shape-corner-extra-small);
  padding: 0.875rem 0.5rem 0.875rem 1rem;
  min-width: 20rem; max-width: 35rem;
  box-shadow: var(--md-sys-elevation-level3);
  position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%);
}
.md-snackbar__message { font: var(--md-sys-typescale-body-medium); }
.md-snackbar__action {
  background: none; border: none;
  color: var(--md-sys-color-inverse-primary);
  font: var(--md-sys-typescale-label-large);
  cursor: pointer; padding: 0.25rem 0.5rem;
}
```

---

## Switch

```html
<label class="md-switch">
  <input type="checkbox" role="switch" aria-checked="false">
  <span class="md-switch__track">
    <span class="md-switch__thumb"></span>
  </span>
</label>
```

```css
.md-switch { display: inline-flex; align-items: center; cursor: pointer; }
.md-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.md-switch__track {
  width: 3.25rem; height: 2rem; border-radius: 1rem;
  background: var(--md-sys-color-surface-variant);
  border: 2px solid var(--md-sys-color-outline);
  position: relative; transition: all 0.2s;
  display: flex; align-items: center; padding: 0 0.25rem;
}
.md-switch__thumb {
  width: 1rem; height: 1rem; border-radius: 50%;
  background: var(--md-sys-color-outline);
  transition: all 0.2s; transform: translateX(0);
}
.md-switch input:checked + .md-switch__track {
  background: var(--md-sys-color-primary);
  border-color: var(--md-sys-color-primary);
}
.md-switch input:checked + .md-switch__track .md-switch__thumb {
  transform: translateX(1.25rem);
  width: 1.5rem; height: 1.5rem;
  background: var(--md-sys-color-on-primary);
}
```

---

## Progress Indicators

```html
<!-- Linear -->
<div class="md-progress-linear" role="progressbar" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">
  <div class="md-progress-linear__track">
    <div class="md-progress-linear__indicator" style="width: 60%"></div>
  </div>
</div>

<!-- Circular -->
<div class="md-progress-circular" role="progressbar">
  <svg viewBox="0 0 48 48">
    <circle class="md-progress-circular__track" cx="24" cy="24" r="20"/>
    <circle class="md-progress-circular__indicator" cx="24" cy="24" r="20"/>
  </svg>
</div>
```

```css
.md-progress-linear__track {
  height: 4px; background: var(--md-sys-color-secondary-container);
  border-radius: var(--md-sys-shape-corner-full); overflow: hidden;
}
.md-progress-linear__indicator {
  height: 100%; background: var(--md-sys-color-primary);
  border-radius: inherit; transition: width 0.3s ease;
}

/* Indeterminate */
.md-progress-linear--indeterminate .md-progress-linear__indicator {
  width: 50% !important;
  animation: linear-progress 1.5s infinite linear;
}
@keyframes linear-progress {
  from { transform: translateX(-100%); }
  to { transform: translateX(300%); }
}

.md-progress-circular svg { width: 3rem; height: 3rem; animation: spin 1.4s linear infinite; }
.md-progress-circular__track { fill: none; stroke: var(--md-sys-color-secondary-container); stroke-width: 4; }
.md-progress-circular__indicator {
  fill: none; stroke: var(--md-sys-color-primary); stroke-width: 4;
  stroke-dasharray: 125.6; stroke-dashoffset: 75; stroke-linecap: round;
  animation: circular-progress 1.4s ease-in-out infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes circular-progress {
  0% { stroke-dashoffset: 100; } 50% { stroke-dashoffset: 20; } 100% { stroke-dashoffset: 100; }
}
```

---

## Material Symbols Icons Setup

```html
<!-- Outlined (default) -->
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined" rel="stylesheet">
<!-- Rounded (preferred for M3) -->
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded" rel="stylesheet">
```

```css
.material-symbols-rounded {
  font-family: 'Material Symbols Rounded';
  font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  font-size: 1.5rem; /* 24px = default */
  line-height: 1;
  user-select: none;
}
/* Filled variant */
.icon-filled { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
```

---

## Badge

```html
<div class="md-badge-container">
  <span class="material-symbols-rounded">notifications</span>
  <span class="md-badge">3</span>
</div>
<div class="md-badge-container">
  <span class="material-symbols-rounded">mail</span>
  <span class="md-badge md-badge--dot"></span>
</div>
```

```css
.md-badge-container { position: relative; display: inline-flex; }
.md-badge {
  position: absolute; top: -0.25rem; right: -0.25rem;
  background: var(--md-sys-color-error);
  color: var(--md-sys-color-on-error);
  border-radius: var(--md-sys-shape-corner-full);
  font: var(--md-sys-typescale-label-small);
  min-width: 1rem; height: 1rem;
  padding: 0 0.25rem;
  display: flex; align-items: center; justify-content: center;
}
.md-badge--dot { min-width: 0.375rem; width: 0.375rem; height: 0.375rem; padding: 0; }
```

---

## Menu

```html
<div class="md-menu" role="menu">
  <div class="md-menu-item" role="menuitem" tabindex="0">
    <span class="material-symbols-rounded">edit</span>
    Edit
  </div>
  <hr class="md-divider">
  <div class="md-menu-item" role="menuitem" tabindex="0">
    <span class="material-symbols-rounded">delete</span>
    Delete
  </div>
</div>
```

```css
.md-menu {
  background: var(--md-sys-color-surface-container);
  border-radius: var(--md-sys-shape-corner-extra-small);
  box-shadow: var(--md-sys-elevation-level2);
  padding: 0.5rem 0; min-width: 12rem;
}
.md-menu-item {
  display: flex; align-items: center; gap: 0.75rem;
  padding: 0 0.75rem 0 0.75rem; height: 3rem;
  font: var(--md-sys-typescale-body-large);
  color: var(--md-sys-color-on-surface);
  cursor: pointer;
}
.md-menu-item:hover { background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent); }
.md-divider { border: none; border-top: 1px solid var(--md-sys-color-outline-variant); margin: 0.5rem 0; }
```
