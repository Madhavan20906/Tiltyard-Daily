# Tiltyard Daily — Figma MCP Integration Rules

## 1. Design Token Definitions

All tokens are **CSS custom properties** in `src/client/index.css` under `:root`. There is no token transformation pipeline — tokens are consumed directly by components via `var(--token)`.

```css
/* src/client/index.css */
:root {
  /* Surfaces */
  --felt:        #173528;   /* primary background — green baize */
  --felt-deep:   #0F241B;   /* deeper felt (overlays, modals) */
  --walnut:      #5B3A24;   /* card/button bg — dark wood */
  --walnut-hi:   #7A5034;   /* walnut hover state */
  --walnut-shadow: #3A2416; /* walnut pressed/shadow */
  --maple:       #E9CFA3;   /* playfield — light wood */
  --maple-dark:  #D6B882;   /* playfield grid lines */

  /* Walls (board edges) */
  --wall-top:    #9A6A41;
  --wall-side:   #6E4628;

  /* Marble palette — ordered 0–3 (matches engine color index) */
  --vermilion:   #E4572E;   /* color 0 */
  --lagoon:      #17A8B8;   /* color 1 */
  --saffron:     #F2B705;   /* color 2 */
  --plum:        #7E52A0;   /* color 3 */

  /* Hole rims */
  --hole-bg:     #0D0805;
  --hole-bg2:    #2A1A10;

  /* Text */
  --cream:       #F4EBD9;   /* primary text on felt */
  --muted:       #B9C7BE;   /* secondary/label text */
  --brass:       #D9A441;   /* accent — gold highlight, focus ring */

  /* Layout constants */
  --radius-pill: 9999px;
  --tap-target:  44px;      /* minimum touch target height */
}
```

**When generating Figma styles from code**: map each `--token` to a Figma color variable with the same name (strip `--`). The marble palette must stay ordered 0–3; Figma color names should be `vermilion`, `lagoon`, `saffron`, `plum`.

---

## 2. Typography

Two variable fonts loaded from `@fontsource-variable`:

| Role | Family | Weight used in code |
|------|--------|---------------------|
| Display / headings | `Fraunces Variable, serif` | 700, 900 |
| Body / UI | `Inter Variable, system-ui, sans-serif` | 400, 600, 700 |

```css
/* Import in index.css — already present */
@import '@fontsource-variable/fraunces/index.css';
@import '@fontsource-variable/inter/index.css';
```

**Rules for Figma**:
- Fraunces only on game title ("Tiltyard Daily", "The Yard"), day numbers, par values, and large stats.
- Inter for all labels, button text, body copy, and leaderboard rows.
- Never mix the two in the same line element.

---

## 3. Component Library

```
src/client/
├── components/           # Reusable atoms
│   ├── Marble.tsx        # Single marble with radial-gradient + animation
│   ├── Board.tsx         # Interactive 3-D tilt playfield
│   ├── BoardThumb.tsx    # Static thumbnail (SVG render of puzzle)
│   ├── Pips.tsx          # Difficulty pip row (up to 5 dots)
│   ├── Stars.tsx         # 1–3 star rating row
│   ├── Jar.tsx           # Animated marble jar counter
│   └── Histogram.tsx     # Tilt-count distribution bars
│
└── screens/              # Full-height screen views
    ├── Tutorial.tsx      # First-play swipe tutorial
    ├── Play.tsx          # Main game board + tilt controls
    ├── Result.tsx        # Post-solve result card + share
    ├── Leaderboard.tsx   # Sorted score list + Avatar
    ├── Hub.tsx           # Daily + archive + community boards
    ├── Workshop.tsx      # Board builder
    └── Stats.tsx         # User streak / star stats panel
```

### Component architecture
- **Function components only**, no classes.
- Props typed with inline TypeScript `type` aliases (not interfaces).
- No context providers — props are passed explicitly.
- Animations driven by CSS class toggles (e.g. `board-tilt-u`) or inline `animation:` strings.
- Size/layout always via inline `style={{ }}` — no CSS Modules.

### Marble color system
Colors are indexed 0–3 and must match engine `Marble.c` values:

```typescript
// src/client/components/Marble.tsx
const MARBLE_COLOURS = ['#E4572E', '#17A8B8', '#F2B705', '#7E52A0'];
const MARBLE_GLYPHS  = ['●', '▲', '■', '◆'];
```

In Figma, create four Marble variants: `c=0` (Vermilion), `c=1` (Lagoon), `c=2` (Saffron), `c=3` (Plum).

---

## 4. Styling Approach

**Hybrid: global CSS utility classes + inline `style={}` props.** No CSS Modules, no Styled Components, no Emotion.

### Global classes (defined in `src/client/index.css`)

| Class | Purpose |
|-------|---------|
| `.btn` | Base button reset + sizing |
| `.btn-primary` | Walnut background button |
| `.btn-brass` | Gold accent button (CTA) |
| `.btn-ghost` | Transparent border button |
| `.skeleton` | Loading shimmer placeholder |
| `.scroll-y` | Scrollable inner container |
| `.maple-grain` | Wood-grain background texture |
| `.board-stage` | CSS perspective wrapper |
| `.board-3d` | 3-D transform container |
| `.board-tilt-{u,d,l,r}` | Tilt animation triggers |
| `.board-shake` | No-op shake feedback |
| `.marble` | Absolute-positioned marble base |
| `.confetti-chip` | Win-screen confetti particle |
| `.star-pop` | Star reveal animation |
| `.ghost-swipe-{r,u}` | Tutorial hand arrow |
| `.marble-drop` | Jar marble drop-in |

### Tailwind v4
Imported via `@import 'tailwindcss'` — utility classes are available but **not currently used** in components (all layout is inline `style`). Tailwind is available for new components.

### Inline style conventions
- Layout: `display: 'flex'`, `flexDirection`, `gap`, `padding`, `height: '100dvh'`
- Colors: always `'var(--token)'` strings, never raw hex in components
- Borders: `'1px solid rgba(255,255,255,0.08)'` pattern for subtle dividers

**Figma → code rule**: when translating a design, map Figma fills to `var(--token)` and use inline `style` for layout. Only add a global CSS class if the same animation or texture is reused in ≥3 places.

---

## 5. Layout Constraints

Reddit Interactive Posts run in a **fixed-size embedded iframe** — there are no responsive breakpoints. All screens use:

```
height: '100dvh'    /* fills iframe exactly */
overflow: 'hidden'  /* outer — no page scroll */
```

Scrollable content uses `.scroll-y` on the inner container. Minimum touch target: `var(--tap-target)` = 44px. Side gutter: 16px (`padding: '0 16px'`).

**Figma artboard sizes**: use 393×852 (iPhone 15 Pro) for primary frames. The game iframe is typically 393×600 within the Reddit post card.

---

## 6. Icon System

**No icon library.** Icons are:

1. **Unicode glyphs** inline in JSX: `←`, `★`, `♥`, `♡`, `●`, `▲`, `■`, `◆`
2. **Emoji** for medals: `🥇 🥈 🥉`
3. **Inline SVG data URIs** in CSS (the felt noise texture)
4. Direction arrows from engine constant: `DIR_ARROW = { U:'↑', D:'↓', L:'←', R:'→' }`

No icon files exist. When adding new icons from Figma: export as inline SVG JSX (`<svg>…</svg>`) sized with `width`/`height` props, using `currentColor` for strokes so they inherit `color` from parent.

---

## 7. Asset Management

```
assets/
└── icon.png    # App icon — generated by scripts/gen-icon.mjs (not yet run)
```

- No CDN. All assets are bundled by Vite.
- No image optimization pipeline.
- Board thumbnails are **rendered to canvas at runtime** in `BoardThumb.tsx` — not static image files.

**Figma export rules**:
- Export decorative backgrounds as SVG, inline in CSS as `background-image: url("data:image/svg+xml,…")`.
- Export raster images at 2× minimum, place in `assets/`, reference as `import iconUrl from '../../assets/icon.png'`.
- Never reference a Figma CDN URL directly in production code.

---

## 8. Build System

| Tool | Role |
|------|------|
| Vite 6 | Bundler |
| `@tailwindcss/vite` | Tailwind v4 plugin |
| `@devvit/start/vite` | Reddit Devvit server bundle (CJS) |
| esbuild (via Vite) | JSX transform (`react-jsx` via tsconfig) |

Two HTML entry points:
```
src/client/splash.html  → dist/client/splash.js   (compact in-feed card)
src/client/game.html    → dist/client/game.js      (full expanded game)
```

Server output: `dist/server/index.cjs`

---

## 9. Figma → Code Workflow

When implementing a Figma frame into this codebase:

1. **Map fills** → `var(--token)` using the token table above. Reject any Figma color not in the palette; ask for the nearest token instead.
2. **Map text styles** → Fraunces for display, Inter for body. Set `fontFamily` inline.
3. **Use existing components first** — `Marble`, `BoardThumb`, `Stars`, `Pips`, `Jar` all exist. Never recreate them from a design.
4. **Buttons** → `.btn` + variant class. No custom button components.
5. **New screens** go in `src/client/screens/`. New atoms go in `src/client/components/`.
6. **Layout** → flexbox inline `style`. No grid unless it's the archive thumbnail grid pattern already in Hub.tsx.
7. **Animations** → add a named `@keyframes` block + trigger class in `index.css`. Do not use inline `animation` strings for board-level effects.
8. **No new dependencies** for UI primitives — the design language is already in CSS + React.

---

## 10. Code Connect Mapping (for Figma MCP)

| Figma component | Code file | Export name |
|----------------|-----------|-------------|
| Marble | `src/client/components/Marble.tsx` | `Marble` |
| BoardThumbnail | `src/client/components/BoardThumb.tsx` | `BoardThumb` |
| Stars | `src/client/components/Stars.tsx` | `Stars` |
| Pips | `src/client/components/Pips.tsx` | `Pips` |
| Jar | `src/client/components/Jar.tsx` | `Jar` |
| Histogram | `src/client/components/Histogram.tsx` | `Histogram` |
| Button/Primary | `src/client/index.css` | `.btn.btn-primary` |
| Button/Brass | `src/client/index.css` | `.btn.btn-brass` |
| Button/Ghost | `src/client/index.css` | `.btn.btn-ghost` |
| Skeleton | `src/client/index.css` | `.skeleton` |
| Screen/Play | `src/client/screens/Play.tsx` | `Play` |
| Screen/Result | `src/client/screens/Result.tsx` | `Result` |
| Screen/Hub | `src/client/screens/Hub.tsx` | `Hub` |
| Screen/Leaderboard | `src/client/screens/Leaderboard.tsx` | `Leaderboard` |
| Screen/Workshop | `src/client/screens/Workshop.tsx` | `Workshop` |
