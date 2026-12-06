# Tiltyard Daily

> *Tilt the board. Everything rolls. Sink every marble in as few tilts as possible.*

Tiltyard Daily is a daily tilt-maze puzzle for Reddit. Each day the community gets one hand-calibrated wooden labyrinth board. Swipe to tilt the board in one of four directions — every marble rolls at once until it hits a wall or another marble. Sink each coloured marble into its matching hole in as few tilts as possible. The simultaneous movement is what makes it fresh: moving one marble always moves the others.

## How to play

- **Swipe or press arrow keys** to tilt the board in four directions.
- Every marble on the board rolls until it hits a wall, the edge, or another marble.
- **Sink each marble into its colour-matched hole.** Holes accept exactly one marble.
- **Black pits** swallow any marble that enters — if you lose a marble, you can Undo.
- Your **score** is the number of effective tilts in your winning solution.
- **Par** is the solver-verified optimal tilt count.
- **Stars**: ★★★ ≤ par with no hints · ★★ ≤ par+2 (or any hinted solve within par+2) · ★ any solve.
- **Clean solve**: 0 undos + 0 hints (shown on result card).
- **Hints** show the best next tilt. The server works out every hint and records it per player per board, so leaving and coming back never resets the count. A hinted solve tops out at ★★, carries a 💡, does not count toward the post's "hit par" percentage, and ranks below every solve made without hints.
- **Ranking**: solves without hints first, then fewest tilts, then fastest verified time, then username (alphabetical) for exact ties. Only your first solve counts; later plays are practice.
- **Time** is measured by the server, from the first time you open the board until your winning tilt (resets don't stop the clock). The device's clock is never used: if the server has no record of when you opened the board, your time shows as "—" and ranks after every verified time with the same tilts.

**Controls:** Swipe (mobile), arrow keys / WASD (desktop), U = Undo, R = Restart.

## The daily loop

A new board posts every day at 00:00 UTC, generated fresh and solver-verified for fairness. Difficulty ramps through the week:

| Day | Label | Board | Par |
|-----|-------|-------|-----|
| Monday | Gentle | 6×6, 2 marbles | 4–5 |
| Tuesday | Easy | 6×6, 2 marbles, 1 pit | 5–6 |
| Wednesday | Steady | 7×7, 3 marbles, 1 pit | 5–7 |
| Thursday | Tricky | 7×7, 3 marbles, 2 pits | 7–8 |
| Friday | Sly | 7×7, 3 marbles, 2 pits | 7–9 |
| Saturday | Devious | 8×8, 4 marbles, 2 pits | 8–11 |
| Sunday | Gauntlet | 8×8, 4 marbles, 3 pits | 9–13 |

Tiltyard Daily #1 = Monday, 30 November 2026. Judges reviewing during Dec 9–16 see the full Mon→Sun ramp (#10–#17).

## Community features

- **The Workshop**: Build your own board in an in-app editor. You must beat your own board first ("proven" boards only, like Mario Maker). The server verifies your solution, finds the true optimal par, and publishes the board as its own Reddit post credited to you (title and card name you as the architect).
- **Community Pick**: Every day at rollover, the most-liked new community board is featured on the next daily post as a bonus round. The architect receives "Architect" flair.
- **Marble Jar**: Every solve today drops a marble into a shared jar shown live on the post in the feed, filling as the community solves.
- **Live solve ticker**: The feed card announces solves as they happen ("u/name just sank it in 7 tilts") alongside today's solver count and par rate, without opening the game.
- **Leaderboard & Histogram**: See how you rank against all solvers, with a tilt-count histogram and "you're among the X% who hit par."
- **Spoiler-free score comments**: "Comment my score as u/you" posts stars, tilts, streak and marble emojis (never the solution) from your own account, as a reply under the app's pinned Scorecards comment.
- **Streak flair**: Your Tiltyard Daily streak appears as subreddit flair (mods can disable). If a streak breaks, the flair resets the next time you open a post, so it never shows a stale count.
- **Pinned daily results**: Once a day is over, the pinned Scorecards comment turns into a results comment on that day's post: solver count, % hit par without hints, the most common score, and the top 3 with 💡 marks and times, plus a link to today's board.
- **Post flair**: Every daily post carries its difficulty (Gentle → Gauntlet, coloured light to dark through the week); community boards are flaired "Community board" and the hub "The Yard".
- **Join prompt**: The result card shows your streak and offers a one-tap Join for the subreddit, so tomorrow's board lands in your feed.
- **Snoovatars**: Shown on the leaderboard, beside the live "just sank it" ticker, "First to sink", and community board authors.
- **Archive**: Every past daily remains its own post, playable forever (streak only counts on the live day).

## For moderators

**Install**: Go to your subreddit and use the Devvit apps section to install Tiltyard Daily. The `onAppInstall` trigger creates the hub post and today's board automatically.

**Menu items** (mod-only, subreddit context menu):
- *Tiltyard Daily: post today's board* — creates today's board post if it doesn't exist (safe to repeat)
- *Tiltyard Daily: create Workshop hub* — creates the community hub post
- Menu item on any Tiltyard Daily post: *Tiltyard Daily: remove this board from picks* — excludes a board from Community Pick

**Settings** (subreddit settings via Devvit):
- `streakFlair`: Award streak flair (default: on)
- `stickyDaily`: Sticky the daily board post (default: on)
- `allowUserBoards`: Allow community board publishing (default: on)

**Scheduler**: Two jobs run automatically:
- `daily-rollover` at 00:00 UTC: creates the new day's board
- `daily-safety` every hour at :15: idempotent safety re-run if midnight job missed

## Tech

- **Platform**: Devvit Web (Interactive Posts, Redis, Scheduler, Realtime, posts and comments, flair, settings, menu actions)
- **Stack**: React 19, TypeScript, Tailwind 4, Hono server, Vite 8
- **Redis schema**: See `src/server/core/store.ts` for full key schema
- **Engine**: Pure-function tilt physics in `src/shared/engine.ts` — deterministic, fully tested
- **Solver**: BFS in `src/shared/solver.ts` — finds true optimal par, state-keyed on colour-interchangeable marble positions
- **Generator**: `src/shared/generator.ts` — random board generation with quality scoring, guaranteed par window per weekday spec
- **Server verification**: Every submitted solution is verified server-side via `replay()` — the client tilt count is never trusted

## Development

```bash
# Prerequisites: Node ≥22, Devvit CLI installed
npm install
npm run login            # Devvit auth
npm run test:unit        # Run engine/solver/generator tests
npm run test:types       # TypeScript type check
npm run lint             # ESLint
npm run build            # Vite build
npm run dev              # devvit playtest (live reload)
npm run deploy           # type-check + lint + devvit upload
```

## Credits & licences

- **Fonts**: Fraunces ([OFL](https://github.com/undercasetype/Fraunces/blob/main/OFL.txt)) and Inter ([OFL](https://github.com/rsms/inter/blob/master/LICENSE.txt)) via `@fontsource-variable`
- **All graphics**: generated in code (CSS/SVG). No external image assets.
- **All sounds**: synthesized via WebAudio API. No audio files.
- **No third-party game assets, no copyrighted characters, no Reddit logos.**

## Hackathon notes

Built November–December 2026 for Reddit's Game of the Day Hackathon (Devpost, sponsor Reddit Inc.). Submission deadline Dec 8, 2026 6:00 PM PT. New project created during the submission period.
