# Tiltyard — "Heirloom Toy" design

A wooden tilt-maze sitting on billiard felt under a single lamp. Everything should feel
like a hand-made toy: hardwood, brass, enamel, printed paper. No glass, neon or generic app chrome.

## Tokens
All in `src/client/styles/tokens.css`. One light source, top-left.

| Group | Use |
|---|---|
| `--felt-*` | table surface behind every screen (radial "lamp pool") |
| `--walnut-*` | board frame, header plaque, buttons, menus |
| `--brass-*` | accents only: hole rims, field hairline, primary button, stars |
| `--paper`, `--ink` | the result scorecard |
| `--m-*` | the four marble enamels |
| `--wood-{mon..sun,ash}-*` | per-day playfield species; set by `data-wood` on the board |
| `--e-*`, `--dur-*`, `--ease-*`, `--r-*` | elevation, motion, radii |

Older screens still use short names (`--felt`, `--brass`, `--muted`…); these are aliased at the
bottom of `:root` onto the new palette.

## Weekday woods
Difficulty rises Monday → Sunday and the wood darkens with it:
Maple · Birch · Oak · Cherry · Teak · Walnut · Ebony; community boards are Ash.
`woodForDay(n)` in `src/client/lib/wood.ts` maps a day number to a species.

## Type
Fraunces (display: titles, scores) + Instrument Sans (UI). No other faces.

## Board anatomy
- Walnut frame → marquetry rope band → inner walnut → 1.5px brass hairline → playfield.
- Walls: flat top face plus a side face; neighbours join into one rail.
- Holes: brass ring, well tinted with its colour, engraved glyph (● ▲ ■ ◆) matching the marble,
  so colour is never the only cue.
- Pits: rounded-square (not round) wells with an ember rim, so they never read as holes.
- Marbles: opaque enamel gradient with specular highlight and the same glyph.

## Motion
- Dragging pre-tilts the board up to 4° on a spring (`lib/spring.ts`); release springs back.
- Marbles that stop against a wall overshoot slightly; sinking/falling accelerates in.
- `prefers-reduced-motion` disables tilt, pre-tilt, confetti and shortens every entrance.

## Design Lab
`npm run lab` opens `src/client/lab.html` (dev only, not in the Devvit build):
`?view=woods` (all species), `?view=play&day=N`, `?view=result&day=N`.
