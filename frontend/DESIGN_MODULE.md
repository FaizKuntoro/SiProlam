# Design Module Documentation (Frontend)

This document describes the **design module** of the frontend: theming, layout, reusable UI primitives, and styling conventions.

## 1) Scope and goals

**Goals**
- A consistent “lux” look-and-feel (dark-first, with light theme support).
- Token-driven styling via CSS variables (no hard-coded colors in component/page CSS unless truly necessary).
- Responsive layout with a sidebar on desktop and overlay sidebar on mobile.

**Non-goals**
- This document does not define backend/UI data contracts.

## 2) Where the design system lives

Core files:
- `src/index.css` — global theme tokens + global primitives (inputs, buttons, cards).
- `src/App.css` — app shell + layout container + responsive sidebar overlay behavior.
- `src/components/Navbar.css` — top navigation styling.
- `src/components/Sidebar.css` — sidebar styling.
- Page CSS (examples):
  - `src/pages/Dashboard.css`
  - `src/pages/Recommendation.css`

Components driving layout/theme:
- `src/App.js` — theme toggle + layout composition (`Navbar`, `Sidebar`, content container).
- `src/components/Navbar.jsx` — theme toggle UI and top-level routes.
- `src/components/Sidebar.jsx` — sidebar nav groups.

## 3) Theme system

### 3.1 Token model

The theme is implemented using **CSS custom properties** under `:root`.

- Dark theme tokens are defined in `:root`.
- Light theme overrides are defined in `:root[data-theme='light']`.

The primary token namespace is `--lux-*`:
- Surfaces: `--lux-bg`, `--lux-bg-alt`, `--lux-surface`, `--lux-card`, `--lux-card-alt`
- Text: `--lux-text`, `--lux-muted`
- Accent: `--lux-accent`, `--lux-accent-strong`, `--lux-accent-soft`
- Status: `--lux-success`, `--lux-info`, `--lux-danger`, `--lux-danger-strong`, `--lux-danger-soft`
- Borders/shadows: `--lux-border`, `--lux-border-strong`, `--lux-shadow`, `--lux-card-shadow`
- Panels (used by complex cards): `--lux-panel-*`

There are also short aliases (for convenience):
- `--accent`, `--accent-2`, `--text`, `--muted`, `--bg`, `--card`, `--border`

### 3.2 How theme toggling works

- `src/App.js` controls theme state and writes it to `localStorage` under `theme`.
- The theme is applied by setting `document.documentElement.dataset.theme = theme`.

That means CSS selectors like:
```css
:root[data-theme='light'] { ... }
```
will apply automatically.

### 3.3 Typography

`src/index.css` imports Google fonts and uses:
- Primary: `Sora`
- Fallback: `Inter` then system fonts

## 4) Global UI primitives (CSS utilities)

Defined in `src/index.css`:

### Inputs
Use `.lux-input` on `<input>`, `<textarea>`, `<select>`.
- Focus rings are tokenized via `--lux-accent` + `--lux-accent-soft`.

### Buttons
Use `.lux-button` for primary CTAs.
- Gradient background uses `--lux-accent` → `--lux-accent-strong`.

Use `.lux-button lux-button--ghost` for secondary/neutral actions.

### Pills / badges
Use `.lux-pill` and `.lux-badge` for small status labels.

### Cards
Use `.lux-card` for standard container blocks.
Use `.lux-card lux-card--soft` for a lighter surface.

## 5) Layout module

Defined in `src/App.css` and composed in `src/App.js`.

### 5.1 Structure

- `.app-shell` — full height wrapper.
- `.layout` — row layout containing sidebar + content.
- `.content` — main page container (glass surface, centered max width).
- `.backdrop` — mobile overlay behind sidebar.

### 5.2 Sidebar behavior

In `src/App.js`:
- `showSidebar` controls whether `<Sidebar />` renders.
- On screens `<= 900px`, the sidebar becomes **fixed** and the `.backdrop` is displayed.
- Background scroll is disabled while the sidebar overlay is open.

Breakpoints are driven by CSS and `matchMedia('(max-width: 900px)')`.

## 6) Navigation components

### Navbar
Files: `src/components/Navbar.jsx`, `src/components/Navbar.css`

Responsibilities:
- Route links (`react-router-dom` `NavLink`) with `.active` styling.
- Theme toggle control (calls `onToggleTheme`).

### Sidebar
Files: `src/components/Sidebar.jsx`, `src/components/Sidebar.css`

Responsibilities:
- Grouped navigation sections that can collapse.
- Uses “pill/badge” patterns for counts/status.

## 7) Page styling patterns

Pages typically follow this pattern:
- A wrap container with responsive padding via `clamp(...)`.
- A title + subtitle block.
- A grid layout using CSS Grid with `12` columns at larger breakpoints.

Example (`src/pages/Dashboard.css`):
- `.dash-wrap`, `.dash-title`, `.dash-grid`
- Utility grid spans: `.col-span-3`, `.col-span-4`, etc.

Example (`src/pages/Recommendation.css`):
- `.rec-wrap`, `.rec-grid`, `.rec-card` variants
- Card variants set `--rec-tone-start`/`--rec-tone-end` (panel tokens) and rely on the shared `rec-card` styling.

## 8) Conventions and guidelines

### Naming
- CSS class names are component/page scoped and descriptive (e.g., `rec-card__header`, `panel-header`).
- Variants use modifier suffixes (e.g., `.rec-card--hero`).

### Tokens first
- Prefer `var(--lux-...)` tokens over hard-coded colors.
- If you must add a new color, add it as a token in `src/index.css` (both dark + light).

### Spacing / sizing
- Prefer `clamp(min, vw-based, max)` to maintain responsive spacing.

### Motion
- Respect `prefers-reduced-motion: reduce` (already supported globally in `src/index.css`).

## 9) Adding a new UI module (recommended workflow)

1. Create the component/page markup in `src/components` or `src/pages`.
2. Add a dedicated CSS file alongside it and import it from the component.
3. Use tokens from `src/index.css`.
4. Reuse primitives where possible (`.lux-card`, `.lux-button`, `.lux-input`).
5. Verify:
   - Dark and light themes
   - Desktop and mobile (`900px` breakpoint)

## 10) Troubleshooting

- **Theme not changing**: confirm `document.documentElement.dataset.theme` updates in `src/App.js`.
- **Colors look wrong in light theme**: add/adjust the token in `:root[data-theme='light']`.
- **Mobile sidebar overlay issues**: check `.layout.with-sidebar` and `.backdrop` rules in `src/App.css`.
