# Tiltyard Daily

**Tilt the board. Every marble rolls. Sink each one in its matching hole, in as few tilts as you can.**

Tiltyard Daily is a daily tilt-maze puzzle built for Reddit with Devvit Web. Every day at midnight UTC the subreddit gets one new wooden board. Everyone plays the same board, there's one score that counts, and the community's results build up live on the post in the feed.

The twist is that **every marble moves at once**. Tilting to bring one marble home also moves the others, so each board is a short puzzle about order and timing, not reflexes. A Monday board takes about a minute; a Sunday board takes real thought.

![Four screens of Tiltyard Daily: the feed card with today's Sunday Gauntlet board, par 12 and the live marble jar; the 20-second tutorial; the Sunday board in play with Undo, Reset and Hint; and the result card with stars, time, rank, a 6-day streak, the score histogram, the Join card and the Comment my score button](https://raw.githubusercontent.com/Madhavan20906/Tiltyard-Daily/main/docs/screens.png)

| | |
|---|---|
| **App** | [developers.reddit.com/apps/tiltyarddaily](https://developers.reddit.com/apps/tiltyarddaily) |
| **Play it** | [r/tiltyarddaily_dev](https://www.reddit.com/r/tiltyarddaily_dev/) · hub post: [The Yard](https://www.reddit.com/r/tiltyarddaily_dev/comments/1ycnz2t/) |
| **Source** | [github.com/Madhavan20906/Tiltyard-Daily](https://github.com/Madhavan20906/Tiltyard-Daily) |
| **License** | [MIT](https://github.com/Madhavan20906/Tiltyard-Daily/blob/main/LICENSE) |

---

## Inspiration

The wooden tilt maze is one of the oldest puzzle toys there is. You hold a board, lean it, and a marble rolls until something stops it. It's physical and instantly understood, but on its own it's a toy, not a puzzle you can score.

Two ideas turned it into a daily game:

1. **Every marble rolls at once.** Add a second marble and the toy becomes a real puzzle: each tilt that helps one marble moves the others too. The question stops being "can I steer this marble?" and becomes "in what order do I tilt so that everything ends up home?" That's a puzzle with a provably best answer, which a computer can find and players can chase.
2. **Everyone gets the same board, once a day.** The best daily games work because a whole community shares one puzzle, one score and one conversation. Reddit is built for exactly that: a post everyone sees, comments where people compare, flair that shows who keeps showing up.

So the goal was a game that feels like a handmade wooden object, takes a minute or two, has one fair score per player, and turns each daily post into a small shared event: a jar filling with marbles, a ticker of people solving, and a pinned results comment when the day ends.

---

## What it does

### How to play

1. **Open today's post** in the subreddit. The card in the feed already shows the date, the difficulty, par, the live marble jar and who has just solved. Tap **Play**.
2. **First time?** A 20-second tutorial with two tiny boards teaches the whole game: lesson 1 is "swipe to tilt, get the marble into its hole", lesson 2 is "every marble rolls at once, avoid the black pit". You can skip it.
3. **Tilt the board** in one of four directions:

   | Device | Tilt | Undo | Restart |
   |---|---|---|---|
   | Phone / touch | Swipe up, down, left, right | **Undo** button | **Reset** button |
   | Desktop | Arrow keys or W A S D | `U` | `R` |

4. **Every marble rolls** in that direction until something stops it.
5. **Sink every marble** into the hole of its own colour. When the last marble drops, the board is solved.
6. **Your score is the number of tilts** in your winning line. Beat or match **par** (the fewest tilts possible) to earn 3 stars.
7. **Comment your score**, check the leaderboard, and come back tomorrow to keep your 🔥 streak.

### The rules, exactly

The game engine is a pure function (`src/shared/engine.ts`). The client and the server both run this same code, so what you see is exactly what the server checks.

**The board** is a grid of cells:

| Cell | Look | Behaviour |
|---|---|---|
| Floor | Wood | Marbles roll across it. |
| Wall | Raised block | Stops a marble in the cell before it. |
| Hole | Coloured ring | Catches a marble **of its own colour**. A marble of another colour rolls straight over it. |
| Filled hole | Hole with a marble in it | Acts as plain floor from then on. |
| Pit | Black well | Swallows **any** marble that rolls in. |

**Marbles** come in up to four colours: Vermilion, Lagoon, Saffron and Plum. A colour can have more than one marble, and each one needs its own hole of that colour. Marbles of the same colour are interchangeable: either one can fill either hole.

**When you tilt:**

1. All marbles move at the same time in the tilt direction.
2. The marble furthest ahead in that direction moves first, so marbles bunch up correctly against walls and each other.
3. Each marble rolls cell by cell until it hits the board edge, a wall or another marble.
4. If it rolls onto an empty hole of its own colour, it **sinks right there**, even mid-roll.
5. If it rolls into a pit, it **falls**. A fall ends the attempt: you see "Lost a marble" and can **Undo tilt** (go back one tilt) or **Restart**.
6. A tilt that moves nothing does **not** count. You hear a soft thunk and your tilt count stays the same.

**Winning:** the board is solved the moment every marble has sunk into a matching hole without any marble falling.

### Scoring: tilts, par and stars

- **Tilts:** the number of tilts in your winning line. Tilts that moved nothing never count, and **undone tilts are removed**. Your score is the line you actually finished with, not every swipe you made.
- **Par:** the fewest tilts that can solve the board. A breadth-first search solver computes it, so par is proven optimal, not a guess.
- **Stars:**

  | Stars | Rule |
  |---|---|
  | ★★★ | Tilts ≤ par **and no hints used** ("you found the best line yourself") |
  | ★★ | Tilts ≤ par + 2, **or** any solve within par + 2 that used hints |
  | ★ | Any other solve |

  A hinted solve can never earn 3 stars. On the result card it's labelled **"Solved with hints"**.
- **Clean solve:** 0 undos and 0 hints. It's shown as a stamp on the result card. Undos never change your score; they only remove the stamp.
- **Hit par:** the post shows the share of solvers who hit par. It counts **only hint-free solves at or under par**, so the percentage means "found the best line on their own".
- **Only your first solve counts.** After you solve, **Practice again** lets you replay the board as often as you like, but practice never changes your result, rank, streak or the community stats.

### Hints

- Tap **Hint** (logged-in players only) and an arrow shows **the best next tilt from where you are now**.
- **The server works out every hint.** It replays your current moves on the real board and runs the solver from that exact position.
- **The server keeps count.** Hints are stored per player per board, and the count **never goes down**. Leaving, reloading, resetting or opening the board on another device doesn't reset it.
- **Dead ends are free.** If no line from your current position can sink every marble (for example, you've trapped a marble), the hint says *"No way to sink every marble from here. Undo or reset."* and **isn't counted**.
- **What hints cost:**
  - At most ★★ ("Solved with hints").
  - A 💡 next to your name on the leaderboard and in your score comment.
  - Your solve doesn't count toward "hit par".
  - You rank **after every solve made without hints**.

### Time

- **The server measures time, never the device.**
  1. When you first open a board, the server records that moment. Only the first open is stored; later opens don't restart the clock.
  2. When your winning tilt arrives, time = server's now − that first-open moment.
- **Resets and reloads don't stop the clock.** Time is "from first look to solved".
- **Limits:** times are clamped between 0.5 seconds and 24 hours.
- **Unverified time:** if the server has no record of your first open (for example, that request never arrived), your time shows as **"—"**. It ranks **after every verified time** with the same tilts. A device-reported time is never used as a fallback.

### Ranking and the leaderboard

Each board has its own leaderboard: a Redis sorted set with one entry per player, made from their **first** solve only. The order is:

1. **Hint-free solves first.** Every solve without hints ranks above every solve that used hints, whatever the tilt counts.
2. **Then fewest tilts.**
3. **Then fastest verified time.** Unverified times ("—") come after all verified times with the same tilts.
4. **Then username, alphabetically**, for exact ties.

All of this is packed into one number, where $h$ is 1 for a hinted solve and 0 otherwise, $n$ is the tilt count, and $t$ is the time in hundredths of a second (9,999,999 when unverified):

$$\text{score} = 10^{12}\,h + 10^{7}\,n + t$$

A lower score ranks higher. Because each part sits in its own range, one part can never outweigh a more important one. The rule is written on the leaderboard itself: *"Fewest tilts, then fastest time. 💡 used hints and ranks after every unhinted solve."*

**The leaderboard screen** shows the top 20 with medals, snoovatars, tilts, 💡 marks and times. If you're outside the top 20, your own row is pinned at the bottom.

### Streaks

- **Your streak goes up by 1** when you solve **today's** daily, as long as you also solved yesterday's daily on its own day. Miss a day and the next solve starts a new streak at 1.
- **Midnight grace:** if you start a board before 00:00 UTC and finish within 15 minutes after, it still counts for the day you started.
- **Archive boards never count toward streaks.** Old boards stay playable forever but can't be used to backfill a missed day.
- Each day can raise your streak only once.
- **Best streak** is kept separately.
- **Where it shows:** on the post card, as a 🔥 line on the result card, in your score comment, in your stats, and as your **subreddit user flair** ("🔥 3-day streak").
- **Broken streaks are cleaned up.** When you open a Tiltyard Daily post after missing a day, your flair resets, so it never shows a stale streak.

### The daily board and the weekly difficulty ramp

- **Rollover:** a new board posts every day at **00:00 UTC**. Tiltyard Daily **#1 was Monday, 30 November 2026**.
- **Post title format:** `Tiltyard Daily #N · Weekday · Difficulty`. The new post is stickied, and yesterday's is unstickied.
- **The weekly ramp:** difficulty climbs through the week, so the game welcomes new players on Monday and challenges regulars by Sunday:

| Day | Difficulty | Board | Marbles (colours) | Pits | Par range |
|---|---|---|---|---|---|
| Monday | Gentle | 6×6 | 2 (2) | 0 | 4–5 |
| Tuesday | Easy | 6×6 | 2 (2) | 1 | 5–6 |
| Wednesday | Steady | 7×7 | 3 (3) | 1 | 5–7 |
| Thursday | Tricky | 7×7 | 3 (3) | 2 | 7–8 |
| Friday | Sly | 7×7 | 3 (2, one colour has two marbles) | 2 | 7–9 |
| Saturday | Devious | 8×8 | 4 (3, one colour has two marbles) | 2 | 8–11 |
| Sunday | Gauntlet | 8×8 | 4 (4) | 3 | 9–13 |

The difficulty is shown as pips (1 to 7) on the card and as **coloured post flair** in the feed, running from green (Gentle) to near-black (Gauntlet).

### Fairness and anti-cheat

The guiding rule: **the device is never trusted with anything that affects a score.**

| Concern | What the game does |
|---|---|
| Faked scores | The client sends only the list of tilts (`U D L R`, at most 999). The server **replays them on the stored board** with the same engine and counts the tilts itself. A line that doesn't win is rejected. |
| Faked time | Time comes from the server's own clock. The device's time is ignored. |
| Hiding hints | The server hands out and counts every hint, and the count only goes up. If the device reports a lower number, the server's number wins. |
| Replaying for a better score | Only the first solve is saved. The check and the save are one atomic Redis step (`hSetNX`), so even a double-tapped final move can't count twice. |
| Streak farming | Only live-day dailies count, each day counts once, and the 15-minute grace window is fixed on the server. |
| Inflated "hit par" | Only hint-free solves at or under par count. |
| Leaderboard order | One numeric score built from the ranking rules, so the ordering is exact and identical for everyone. |
| Same board for all | Each daily is generated once, locked in Redis and stored. Two servers racing at midnight can't create two different boards (lock with stale-lock takeover after 2 minutes). |
| Broken daily | Par is proven by a full search, and every daily is solver-verified before it's posted. |
| Community boards | The author must beat their own board first, the server replays that solution, and the solver computes the real par. |
| Spam | Publishing is limited to 5 boards per player per day. Titles must be 3–40 characters with no links. A board can't be liked by its own author. |
| Spoilers | Score comments show stars, tilts, streak and marble colours, never the solution path. |

### Reddit-native features

Tiltyard Daily is built to feel native to Reddit and to bring players back every day.

**Flair**
- **Streak user flair:** "🔥 N-day streak", updated on each live solve and reset when a streak breaks. Mods can turn it off.
- **Architect title:** players whose board becomes a Community Pick get "· Architect" added to their flair.
- **Difficulty post flair:** every daily is flaired with its difficulty, Gentle through Gauntlet, in a colour ramp from green to near-black. Community boards are flaired "Community board" and the hub "The Yard".

**Comments**
- **Comment my score:** after solving, **"Comment my score as u/you"** posts a spoiler-free scorecard **from the player's own account**:
  ```
  Tiltyard Daily #7 · Sunday · Gauntlet
  ⭐⭐  12 tilts (par 11) · clean solve
  🔥 3-day streak
  🟠🔵🟡🟣 all home
  ```
- **Pinned Scorecards thread:** score comments are replies under one comment the app pins on each board, as Reddit's user-action rules require. The thread is created on the first share.
- **Pinned final results:** when the day rolls over, that pinned comment is **edited into the day's final results**. It lists solvers, % who hit par without hints, the most common score, the top 3 (🥇🥈🥉) with times and 💡 marks, and a link to the new board. Everyone's scorecards stay underneath it.
- Each player can comment once per board, and the button is a separate, clearly labelled choice. Score comments are never automatic and never required to play.

**Snoovatars**
- Player avatars appear on the **leaderboard**, beside the **live solve ticker**, next to **"First to sink"**, and on **community board authors**.

**Streaks**
- On the post card, the result screen, comments, stats and flair.

**Live community on the feed card (Devvit Realtime)**
- **Marble Jar:** every solve drops that board's marbles into a shared jar on the post card, which fills **live** as people solve.
- **Live ticker:** "u/name just sank it in 7 tilts", with their snoovatar, appears on the card in real time.
- **Live count:** the number of solvers updates on the card without reloading.

**Posts**
- One **daily post** each day, created, flaired and stickied automatically.
- **Community boards become real Reddit posts**, credited to their architect.
- A **hub post, "The Yard"**, holds today's board, the full archive and community boards.

**Join**
- The result card has a separate **Join r/subreddit** button so tomorrow's board shows up in your feed (`reddit.subscribeToCurrentSubreddit`).
- Reddit enables subscribing on a player's behalf once the app is approved. Until then the button explains how to join from the subreddit instead.

### The Workshop: community boards

Anyone can design a board and publish it as its own Reddit post (open it from the hub's **Build a board** or the subreddit menu **"Tiltyard Daily: build a board"**).

**Building:**
- Pick a size (5×5 to 8×8) and paint with tools: wall, pit, marble (four colours), matching hole, and eraser.
- Your draft is saved on your device as you go.

**Rules for publishing (checked on the server):**
1. Every colour needs as many holes as marbles (1–6 marbles in total), and marbles must start on plain floor, one per cell.
2. **You must beat your own board first.** You test-play it, and your winning line is sent with the board. The server replays it and refuses boards that weren't beaten.
3. The **solver computes the true par**. If it finds a shorter line than yours, the board publishes with the solver's par and tells you "the solver found a faster line than yours!"
4. Par must be **at least 3**. Trivial boards are refused.
5. Title 3–40 characters, no links. At most 5 boards per player per day. Mods can turn community boards off.

**After publishing**, the board gets its own post (flaired "Community board") with its own leaderboard, solvers, hit-par rate, Scorecards thread and live jar. Other players can **like** it; liking is a toggle, and you can't like your own board.

**Community Pick:** at each daily rollover, the most-liked board published in the last 72 hours is featured on the new daily post as a **bonus round**. It needs at least 1 like and can never have been featured before. Its architect gets the "Architect" flair title. A board counts as featured only once the daily post showing it exists, so a failed post never uses up a board's one feature. Mods can remove any board from picks.

### Every screen, explained

![Four more screens: the leaderboard with medals, the Yard hub with today's board, the archive and top community boards, the Workshop board editor, and the feed card after solving with 3 stars and a 6-day streak](https://raw.githubusercontent.com/Madhavan20906/Tiltyard-Daily/main/docs/community.png)

| Screen | What's on it |
|---|---|
| **Feed card** (splash) | Wordmark, date, difficulty pips and par. A one-line description for new players. The live marble jar, ticker and solver count, plus the hit-par %. The Community Pick bonus round when there is one. If you've solved: your stars, tilts and streak. |
| **Tutorial** | Two tiny boards with an animated swipe hint, about 20 seconds. Skippable, and shown once. |
| **Play** | The board, header with tilts vs par, and Undo / Reset / Hint controls. A "Lost a marble" sheet when one falls. Swipes made during an animation are queued, so fast players never lose a tilt. |
| **Result** | Stars and verdict, tilts, time, undos, hints, rank. The 🔥 streak line and clean-solve stamp. Histogram of everyone's scores, solvers, hit par, first solver (with snoovatar) and a countdown to the next board. Buttons: Comment my score, Join, Leaderboard, Practice again, Build a board. |
| **Leaderboard** | Top 20 with medals, avatars, 💡 marks and times, your own row if lower, and the ranking rule in one line. |
| **The Yard** (hub) | Today's board, the archive of every past daily (each playable forever), Top and New community boards with likes, your stats, and the Workshop. |
| **Stats** | Puzzles solved, 3-star solves, current streak, best streak, boards built. |
| **Workshop** | The board editor with test play and publish. |

### For moderators

**Install:** add the app to your subreddit from the Devvit apps directory. On install it creates the hub post and today's board automatically.

**Menu actions:**

| Action | Where | What it does |
|---|---|---|
| Tiltyard Daily: health check | Subreddit menu | Re-applies post flair to today, yesterday and the hub and reads it back from Reddit. Makes sure yesterday's results comment is pinned. Checks your avatar. Shows a summary and logs each line. |
| Tiltyard Daily: post today's board | Subreddit menu | Creates today's board if it doesn't exist. Safe to repeat. |
| Tiltyard Daily: create Workshop hub | Subreddit menu | Posts "The Yard" hub. |
| Tiltyard Daily: recount stats | Subreddit menu | Rebuilds hit-par counts and stored stars from saved results. |
| Tiltyard Daily: build a board | Subreddit menu (everyone) | Opens the Workshop. |
| Tiltyard Daily: remove this board from picks | Post menu | Excludes a community board from Community Pick. If it's today's pick, it's cleared. |

**Settings:**

| Setting | Default | Effect |
|---|---|---|
| Award streak flair | On | Shows each player's streak as user flair. |
| Sticky the daily board | On | Stickies today's board and unstickies yesterday's. |
| Allow community boards | On | Lets players publish boards from the Workshop. |

**Scheduled jobs:**
- `daily-rollover` at 00:00 UTC creates the new board, then turns yesterday's Scorecards thread into its pinned final results.
- `daily-safety` at :15 every hour runs the same job again. It's idempotent, so it only fills in anything a failed midnight run missed.

### Accessibility and polish

- **Colour-blind friendly:** every marble and its matching hole carry the same shape glyph (● ▲ ■ ◆) as well as the colour.
- **Accessible:** keyboard play (arrows/WASD, U, R), visible focus rings, `prefers-reduced-motion` support, live-region announcements ("Solved in 9 tilts", "A marble fell into a pit"), WCAG AA text contrast, and layouts that work down to 390px phones and up to desktop.
- **Sound and touch:** all sound is synthesized with the WebAudio API (rolls, clacks, plops, wins), and haptic patterns play on supported phones.
- **Handmade look:** a carved-walnut-and-brass board, Fraunces display type and Instrument Sans UI type. All graphics are drawn in code (CSS/SVG); there are no image or audio assets apart from the app icon.

---

## How we built it

Tiltyard Daily is a **Devvit Web** app: a React client running inside the Reddit post, and a Hono server running on Reddit's Devvit runtime with Redis, Realtime and the Reddit API.

**Stack:**
- Devvit Web 0.15.6
- React 19 and TypeScript
- Hono 4 on Node, with `@hono/node-server`
- Vite 6 and Tailwind 4
- Node's built-in test runner via `tsx`

### Architecture

```
            ┌──────────────────────── Reddit post ─────────────────────────┐
            │  splash.html (feed card)          game.html (expanded view)  │
            │  jar · ticker · pick · streak     tutorial · play · result · │
            │                                   leaderboard · hub · stats ·│
            │                                   workshop                   │
            │        React 19 + the shared engine (same physics)           │
            └───────────────┬──────────────────────────────▲───────────────┘
                            │ fetch /api/*                 │ Realtime: live solves
                            ▼                              │
┌───────────────────────── Devvit server (Hono on Node) ───┴───────────────────┐
│  routes/api.ts        init · start · hint · complete · leaderboard · share · │
│                       board/publish · board/like · subscribe · hub ·         │
│                       tutorial-done                                          │
│  routes/scheduler.ts  daily-rollover (00:00 UTC + hourly safety run)         │
│  routes/menu.ts       mod actions: health, post, hub, recount, unfeature     │
│  routes/triggers.ts   on install / on upgrade                                │
│                                                                              │
│  core/days.ts     generate + lock + post the daily, Community Pick           │
│  core/boards.ts   publish and like boards, hub data, one-time migrations     │
│  core/native.ts   post flair, Scorecards thread, final results, health check │
│  core/flair.ts    streak and Architect user flair                            │
│  core/recap.ts    final-results text (pure function, tested)                 │
│  core/store.ts    Redis keys, ranking score, streak maths                    │
│                                                                              │
│  Redis: all game state      Realtime: channel tiltyarddaily_{board}          │
│  Reddit API: posts, comments, flair, sticky, subscribe, snoovatars           │
└──────────────────────────────────────────────────────────────────────────────┘

  src/shared (used by both sides)
    engine.ts     tilt physics, replay, encode/decode, validation
    solver.ts     breadth-first search: par and hints
    generator.ts  seeded board generation with quality scoring
    daily.ts      epoch, weekday specs, stars
    api.ts        request/response types
```

### One engine for client and server

- **`engine.ts`:** deterministic tilt physics (`tilt`, `replay`), board encoding (`6x6|cells|marbles`), and validation. The client uses it to animate; the server uses it to verify. Because it's the same function, the server's check always agrees with what the player saw.
- **`solver.ts`:** breadth-first search over board states. Each state key is the filled holes plus the sorted (colour, position) pairs, so same-colour marbles collapse into one state. That gives a **proven minimum** par (searching up to 30 tilts and 250,000 states). `hintFrom` runs the same search from the player's current position to give the best next tilt.
- **`generator.ts`:** seeded random boards plus a quality filter.

### How a daily board is made

1. The day's number seeds a random generator, and that weekday's spec sets size, marbles, pits and wall density.
2. Candidate boards are generated for up to 2 seconds (at most 40 candidates).
3. The solver solves each one. A candidate is kept only if:
   - it can be solved,
   - its par falls inside the weekday's range, and
   - its optimal line uses **at least 3 different directions** (no "left, left, left" boards).
4. Each kept board gets a quality score. It rewards more directions in the solution, fewer equally good first moves (a clear opening to find, not a coin flip), and more solver effort (more interesting positions).
5. The best-scoring board is stored once in Redis, and **everyone plays that exact board**.

### A solve, end to end

1. **Open:** the game loads with `GET /api/init`, which returns the board, your result if any, community stats, streak, hints so far and whether you've seen the tutorial. `POST /api/start` records your first-open time.
2. **Play:** physics run locally for instant animation. **Hint** calls `POST /api/hint` with your moves; the server replays them, solves from there and records the hint.
3. **Finish:** `POST /api/complete` sends only the move string. The server:
   1. Replays it and computes tilts, time, hints and stars.
   2. Atomically saves the first result.
   3. Updates the histogram, solver and hit-par counts, the leaderboard, your stats, streak and flair.
   4. **Broadcasts the solve over Realtime** to every open card for that board, so the jar, ticker and solver count update live.
4. **Share:** `POST /api/share` builds the spoiler-free scorecard and posts it as the player, as a reply under the pinned Scorecards thread.

### The daily rollover

The scheduler calls `ensureDaily(today)`:
1. Take the day's lock in Redis (with stale-lock takeover).
2. Generate the board and choose the Community Pick.
3. Create the post, then save the board.
4. Set the post flair, stickying today's post and unstickying yesterday's.
5. Mark the pick and award the Architect flair.

Then `postDailyRecap(yesterday)` edits yesterday's Scorecards thread into the final results and keeps it pinned. A per-day flag means it runs only once, and if it fails the flag is cleared so the next hourly run retries.

### Redis data model

| Key | Type | Holds |
|---|---|---|
| `day:{n}` | hash | Board code, par, solution, difficulty, post id, Community Pick, Scorecards thread id, results flag |
| `today`, `days` | string, zset | Current day number; list of all days |
| `res:{board}` | hash | Player → first result (tilts, time, stars, undos, hints, shared) |
| `lb:{board}` | zset | Leaderboard: player → ranking score |
| `hist:{board}` | hash | Tilt count → number of players |
| `meta:{board}` | hash | Solvers, hit-par count, marbles sunk, first solver |
| `hints:{board}` / `start:{board}` | hash | Player → hints handed out / first-open time |
| `user:{name}` | hash | Solved, 3-star solves, streak, best streak, last live day, boards built, Architect, tutorial, joined |
| `avatar:{name}` | string | Snoovatar URL (30 days) or a short-lived "none" marker |
| `board:{id}`, `boards:new`, `boards:likes`, `boards:featured`, `likes:{id}` | hash / zsets | Community boards, newest, likes, featured, who liked |
| `post:{postId}` | string | Which board a post shows (daily, board or hub) |
| `rl:publish:{name}`, `sharelock:{board}` | string / hash | Publish rate limit; one share per player per board |

Board keys are `d{n}` for dailies and `b{id}` for community boards.

### Reliability

- **Idempotent daily creation:** a lock per day, a takeover if a run dies, and an hourly safety run.
- **Results posted once:** guarded by a per-day flag, cleared on failure so the next run retries.
- **One-time migrations** run on first load after an upgrade (flag hash), for example a post-flair backfill and a hit-par recount.
- **Logs for every action:** each player action logs one `[tiltyarddaily] event:` line (open, tutorial, hint, solve, share, join, publish, like, flair), so behaviour on Reddit can be verified from `devvit logs`.
- **Cache-safe releases:** client files get content-hashed names, so Reddit never serves an old build after an update.

### Testing and verification

- **Unit tests** (Node's test runner) cover the tilt physics, the solver, the daily rules and stars, the ranking score (including hinted and unverified-time ordering), and the final-results text.
- **Every change ships through one script:** type check, lint, build, upload.
- **Screen checks:** every screen was checked at phone (390px) and desktop widths in a design lab that renders each screen with sample data.
- **Checked on the live subreddit:** daily posts, flair, pinned results, score comments, snoovatars and the midnight rollover were confirmed on Reddit, using the per-action logs and a moderator health check that reads back from Reddit what it set.

---

## Challenges we ran into

**1. Making the score impossible to fake.**
Tilt counts were replayed on the server from the start, but early versions took the solve time and the hint count from the device. That's unacceptable for a leaderboard. The fix built on the engine being a pure function shared by client and server:
- The client sends only its moves, and the server replays them.
- Time moved to the server: it records the first open and measures to the winning tilt.
- Hints moved to the server too (see the next challenge).
- When that start record is missing, the time is marked unverified instead of falling back to the device clock.

**2. Making hints fair.**
Early on, a player could use hints, solve at par, and still get 3 stars, count toward "hit par" and rank first. That breaks what a score means. The rules were redesigned:
- The server computes and counts every hint, and the count only goes up.
- Hinted solves cap at 2 stars, carry a 💡, don't count toward hit par, and rank after every hint-free solve.
- Hints at a dead end are free, because they give the player nothing.

Existing results were migrated so old data follows the new rules.

**3. Exact ranking in one number.**
Redis sorted sets order by a single score, but the ranking has four levels (hints, tilts, time, name). Packing them into one number with non-overlapping ranges makes the order exact. Unverified times use a sentinel value that sorts after every real time with the same tilts. The sorted set breaks exact ties alphabetically.

**4. Midnight is hard.**
- **Two runs at once:** a scheduler run and a player opening the post at 00:00 could both try to create the day's board. A Redis lock stops that, and a run that dies mid-generation gets its stale lock taken over after 2 minutes.
- **Burned Community Picks:** a pick used to be marked before its daily post existed, so a failed post wasted it. Now it's marked only after the post succeeds.
- **Lost streaks:** a player who started at 23:58 and finished at 00:03 lost their streak. Now a 15-minute grace window counts it for the day they started.

**5. Reddit's own rules and formatting.**
- **Single line breaks:** Reddit's markdown merges them, so score comments and the results comment collapsed into one line. Both now use paragraph breaks, with a test so it can't regress.
- **Pinned thread required:** Reddit's user-action rules require score comments to reply to a pinned comment. A Scorecards thread is created on the first share and turned into the final results at rollover.
- **Join:** subscribing on a player's behalf only works once Reddit approves the app, so the Join button fails politely until then.
- **Emoji:** the 🎱 emoji rendered as a tiny "o" in Reddit's flair font, so streak flair switched to 🔥.

**6. Shipping to Reddit reliably.**
- **Stale builds:** `devvit upload` uploads the existing build without rebuilding, so several versions shipped stale code. The deploy script now always type-checks, lints and builds first.
- **Stale cache:** Reddit kept serving old client files because they had the same names every release. Content-hashed filenames fixed it.
- **Silent failures:** some features failed quietly on Reddit. Every player action now writes a log line, and a moderator health check reads back from Reddit what it set.

**7. Snoovatars.**
The avatar the platform passes in was often empty, so the leaderboard showed letters even for players with avatars. The game now asks Reddit for each player's avatar, falls back to their profile picture, and remembers the result, re-checking "no avatar" daily so one failed lookup doesn't hide an avatar for long.

---

## Accomplishments that we're proud of

- **A daily cycle that runs on its own.** Every midnight the game creates a new solver-verified board, posts it, flairs it with its difficulty, stickies it, unstickies yesterday's, and pins yesterday's final results. An hourly safety run makes sure nothing is missed or posted twice. This has been confirmed on the live subreddit.
- **A score you can trust.** Tilts are replayed on the server, time is measured by the server, hints are counted by the server, and only the first solve counts. One numeric score encodes the full ranking rule exactly.
- **Par is proven, not guessed.** Every daily and every community board has its par computed by a full breadth-first search, and every daily is chosen from candidates by a quality score.
- **Deeply Reddit-native.** Streak and Architect user flair, difficulty post flair, score comments from the player's own account under a pinned Scorecards thread, pinned daily results, snoovatars across the game, a live marble jar and solve ticker on the feed card, community boards as real posts, and a Join button.
- **Players make content.** The Workshop lets anyone build a board. The server makes sure it's beatable and computes its real par, and the most-liked board becomes the next day's bonus round.
- **A crafted feel.** A walnut-and-brass board that tilts in 3D, glossy enamel marbles, synthesized wooden sounds, haptics, colour-blind glyphs, and full keyboard and reduced-motion support. All graphics and sound are made in code.
- **Onboarding in 20 seconds.** Two tiny boards teach the whole game.

---

## What we learned

- **Fairness is a design problem, not only a security problem.** The hardest questions weren't about cheating; they were about what a score should mean. Deciding that "3 stars" and "hit par" mean "found it yourself" shaped hints, ranking and the stats.
- **Share the engine.** Making the physics a pure function used by both client and server removed a whole class of disagreements and made server verification nearly free.
- **Encode rules in data structures.** Packing the ranking into one sorted-set score made the leaderboard exact and fast, and kept the rule in one place.
- **Time-based systems need idempotency everywhere.** Locks, once-only flags that clear on failure, and an hourly safety run make a daily game survive missed jobs and races.
- **Know the platform's rules.** Reddit's markdown, its rules for posting on a user's behalf, its app approval steps and its upload behaviour all mattered as much as the code.
- **Make the live system observable.** Per-action logs and a health check that reads back from Reddit turned "I think it works" into "Reddit confirms it works".

---

## What's next for Tiltyard Daily

- **Reddit approval for user actions,** so Join and score comments work from every player's own account.
- **Weekly and monthly leaderboards,** plus streak milestones (7, 30, 100 days) as flair badges.
- **Themed weeks and new pieces:** one-way tiles, portals and ice that change how marbles roll, introduced one at a time so the weekly ramp stays readable.
- **Workshop upgrades:** remixing a community board, featured architects, and a "beat the architect" score on each board.
- **Head-to-head racing:** two players on the same board at the same moment, using Realtime.
- **More languages,** so the feed card and tutorial welcome players in their own language.
