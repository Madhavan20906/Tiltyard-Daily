<div align="center">

# Tiltyard Daily

**Tilt the board. Every marble rolls. Sink each one in its matching hole, in as few tilts as you can.**

</div>

Tiltyard Daily is a daily tilt-maze puzzle built for Reddit with Devvit Web. Every day at midnight UTC the subreddit gets one new wooden board. Everyone plays the same board, there's one score that counts, and the community's results build up live on the post in the feed.

<div align="center">

![Four screens of Tiltyard Daily: the feed card with today's Sunday Gauntlet board, par 12 and the live marble jar; the 20-second tutorial; the Sunday board in play with Undo, Reset and Hint; and the result card with stars, time, rank, a 6-day streak, the score histogram, the Join card and the Comment my score button](https://raw.githubusercontent.com/Madhavan20906/Tiltyard-Daily/main/docs/screens.png)

</div>

The twist is that **every marble moves at once**. Tilting to bring one marble home also moves the others, so each board is a short puzzle about order and timing, not reflexes. A Monday board takes about a minute; a Sunday board takes real thought.

| App | Play it | Source | License |
| :--- | :--- | :--- | :--- |
| [developers.reddit.com/apps/tiltyarddaily](https://developers.reddit.com/apps/tiltyarddaily) | [r/tiltyarddaily_dev](https://www.reddit.com/r/tiltyarddaily_dev/) (the hub post: <https://www.reddit.com/r/tiltyarddaily_dev/comments/1ycnz2t/>) | <https://github.com/Madhavan20906/Tiltyard-Daily> | [MIT](LICENSE) |

---

## Contents

1. [How to play](#1-how-to-play)
2. [The rules, exactly](#2-the-rules-exactly)
3. [Scoring: tilts, par and stars](#3-scoring-tilts-par-and-stars)
4. [Hints](#4-hints)
5. [Time](#5-time)
6. [Ranking and the leaderboard](#6-ranking-and-the-leaderboard)
7. [Streaks](#7-streaks)
8. [The daily board and the weekly difficulty ramp](#8-the-daily-board-and-the-weekly-difficulty-ramp)
9. [Fairness and anti-cheat](#9-fairness-and-anti-cheat)
10. [Reddit-native features](#10-reddit-native-features)
11. [The Workshop: community boards](#11-the-workshop-community-boards)
12. [Every screen, explained](#12-every-screen-explained)
13. [For moderators](#13-for-moderators)
14. [Architecture](#14-architecture)
15. [Accessibility and polish](#15-accessibility-and-polish)
16. [Development](#16-development)
17. [Credits and license](#17-credits-and-license)

---

## 1. How to play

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

---

## 2. The rules, exactly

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

---

## 3. Scoring: tilts, par and stars

- **Tilts:** the number of tilts in your winning line. Tilts that moved nothing never count, and **undone tilts are removed**. Your score is the line you actually finished with, not every swipe you made.
- **Par:** the fewest tilts that can solve the board. A breadth-first search solver computes it (`src/shared/solver.ts`), so par is proven optimal, not a guess.
- **Stars** (`starsFor` in `src/shared/daily.ts`):

  | Stars | Rule |
  |---|---|
  | ★★★ | Tilts ≤ par **and no hints used** ("you found the best line yourself") |
  | ★★ | Tilts ≤ par + 2, **or** any solve within par + 2 that used hints |
  | ★ | Any other solve |

  A hinted solve can never earn 3 stars. On the result card it's labelled **"Solved with hints"**.
- **Clean solve:** 0 undos and 0 hints. It's shown as a stamp on the result card. Undos never change your score; they only remove the stamp.
- **Hit par:** the post shows the share of solvers who hit par. It counts **only hint-free solves at or under par**, so the percentage means "found the best line on their own".
- **Only your first solve counts.** After you solve, **Practice again** lets you replay the board as often as you like, but practice never changes your result, rank, streak or the community stats.

---

## 4. Hints

- Tap **Hint** (logged-in players only) and an arrow shows **the best next tilt from where you are now**.
- **The server works out every hint.** It replays your current moves on the real board and runs the solver from that exact position (`/api/hint`).
- **The server keeps count.** Hints are stored per player per board (`hints:{board}` in Redis), and the count **never goes down**. Leaving, reloading, resetting or opening the board on another device doesn't reset it.
- **Dead ends are free.** If no line from your current position can sink every marble (for example, you've trapped a marble), the hint says *"No way to sink every marble from here. Undo or reset."* and **isn't counted**.
- **What hints cost:**
  - At most ★★ ("Solved with hints").
  - A 💡 next to your name on the leaderboard and in your score comment.
  - Your solve doesn't count toward "hit par".
  - You rank **after every solve made without hints** (see §6).

---

## 5. Time

- **The server measures time, never the device.**
  1. When you first open a board, the server records that moment (`/api/start`, `start:{board}`). Only the first open is stored; later opens don't restart the clock.
  2. When your winning tilt arrives, time = server's now − that first-open moment.
- **Resets and reloads don't stop the clock.** Time is "from first look to solved".
- **Limits:** times are clamped between 0.5 seconds and 24 hours.
- **Unverified time:** if the server has no record of your first open (for example, that request never arrived), your time shows as **"—"**. It ranks **after every verified time** with the same tilts. A device-reported time is never used as a fallback.

---

## 6. Ranking and the leaderboard

Each board has its own leaderboard: a Redis sorted set with one entry per player, made from their **first** solve only. The order is:

1. **Hint-free solves first.** Every solve without hints ranks above every solve that used hints, whatever the tilt counts.
2. **Then fewest tilts.**
3. **Then fastest verified time.** Unverified times ("—") come after all verified times with the same tilts.
4. **Then username, alphabetically**, for exact ties.

All of this is packed into one number (`lbScore` in `src/server/core/store.ts`):

```
score = (hinted ? 1,000,000,000,000 : 0)
      + tilts × 10,000,000
      + time in hundredths of a second   (or 9,999,999 when unverified)
```

A lower score ranks higher. Because each part sits in its own range, one part can never outweigh a more important one. The rule is written on the leaderboard itself: *"Fewest tilts, then fastest time. 💡 used hints and ranks after every unhinted solve."*

**The leaderboard screen** shows the top 20 with medals, snoovatars, tilts, 💡 marks and times. If you're outside the top 20, your own row is pinned at the bottom.

---

## 7. Streaks

- **Your streak goes up by 1** when you solve **today's** daily, as long as you also solved yesterday's daily on its own day. Miss a day and the next solve starts a new streak at 1.
- **Midnight grace:** if you start a board before 00:00 UTC and finish within 15 minutes after, it still counts for the day you started.
- **Archive boards never count toward streaks.** Old boards stay playable forever but can't be used to backfill a missed day.
- Each day can raise your streak only once.
- **Best streak** is kept separately.
- **Where it shows:** on the post card, as a 🔥 line on the result card, in your score comment, in your stats, and as your **subreddit user flair** ("🔥 3-day streak").
- **Broken streaks are cleaned up.** When you open a Tiltyard Daily post after missing a day, your flair resets, so it never shows a stale streak.

---

## 8. The daily board and the weekly difficulty ramp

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

**How a daily board is made** (`src/shared/generator.ts`, `src/server/core/days.ts`):

1. The day's number seeds a random generator, and that weekday's spec sets size, marbles, pits and wall density.
2. Candidate boards are generated for up to 2 seconds (at most 40 candidates).
3. The solver solves each one. A candidate is kept only if:
   - it can be solved,
   - its par falls inside the weekday's range, and
   - its optimal line uses **at least 3 different directions** (no "left, left, left" boards).
4. Each kept board gets a quality score. It rewards more directions in the solution, fewer equally good first moves (a clear opening to find, not a coin flip), and more solver effort (more interesting positions).
5. The best-scoring board is stored once in Redis, and **everyone plays that exact board**.

---

## 9. Fairness and anti-cheat

The guiding rule: **the device is never trusted with anything that affects a score.**

| Concern | What the game does |
|---|---|
| Faked scores | The client sends only the list of tilts (`U D L R`, at most 999). The server **replays them on the stored board** with the same engine and counts the tilts itself. A line that doesn't win is rejected. |
| Faked time | Time comes from the server's own clock (§5). The device's time is ignored. |
| Hiding hints | The server hands out and counts every hint, and the count only goes up. If the device reports a lower number, the server's number wins. |
| Replaying for a better score | Only the first solve is saved. The check and the save are one atomic Redis step (`hSetNX`), so even a double-tapped final move can't count twice. |
| Streak farming | Only live-day dailies count, each day counts once, and the 15-minute grace window is fixed on the server. |
| Inflated "hit par" | Only hint-free solves at or under par count. |
| Leaderboard order | One numeric score built from the rules in §6, so the ordering is exact and identical for everyone. |
| Same board for all | Each daily is generated once, locked in Redis and stored. Two servers racing at midnight can't create two different boards (lock with stale-lock takeover after 2 minutes). |
| Broken daily | Par is proven by a full search, and every daily is solver-verified before it's posted. |
| Community boards | The author must beat their own board first, the server replays that solution, and the solver computes the real par (§11). |
| Spam | Publishing is limited to 5 boards per player per day. Titles must be 3–40 characters with no links. A board can't be liked by its own author. |
| Spoilers | Score comments show stars, tilts, streak and marble colours, never the solution path. |

---

## 10. Reddit-native features

Tiltyard Daily is built to feel native to Reddit and to bring players back every day.

### Flair
- **Streak user flair:** "🔥 N-day streak", updated on each live solve and reset when a streak breaks. Mods can turn it off.
- **Architect title:** players whose board becomes a Community Pick get "· Architect" added to their flair.
- **Difficulty post flair:** every daily is flaired with its difficulty, Gentle through Gauntlet, in a colour ramp from green to near-black. Community boards are flaired "Community board" and the hub "The Yard". (The subreddit's post flair display must be turned on in Mod Tools for the feed to show it.)

### Comments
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

### Snoovatars
Player avatars appear on the **leaderboard**, beside the **live solve ticker**, next to **"First to sink"**, and on **community board authors**. Players without an avatar get a clean letter monogram.

### Streaks
See §7: on the card, the result screen, comments, stats and flair.

### Live community on the feed card (Devvit Realtime)
- **Marble Jar:** every solve drops that board's marbles into a shared jar on the post card, which fills **live** as people solve.
- **Live ticker:** "u/name just sank it in 7 tilts", with their snoovatar, appears on the card in real time.
- **Live count:** the number of solvers updates on the card without reloading.

### Posts
- One **daily post** each day, created, flaired and stickied automatically.
- **Community boards become real Reddit posts**, credited to their architect.
- A **hub post, "The Yard"**, holds today's board, the full archive and community boards.

### Join
The result card has a separate **Join r/subreddit** button so tomorrow's board shows up in your feed (`reddit.subscribeToCurrentSubreddit`). Reddit enables subscribing on a player's behalf once the app is approved. Until then the button explains how to join from the subreddit instead.

---

## 11. The Workshop: community boards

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

---

## 12. Every screen, explained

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

---

## 13. For moderators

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

**To show post flair in the feed:** Mod Tools → Post flair → turn on post flair for the community.

---

## 14. Architecture

Tiltyard Daily is a **Devvit Web** app: a React client running inside the Reddit post, and a Hono server running on Reddit's Devvit runtime with Redis, Realtime and the Reddit API.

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

### Shared code: one engine for client and server
- **`engine.ts`:** deterministic tilt physics (`tilt`, `replay`), board encoding (`6x6|cells|marbles`), and validation. The client uses it to animate; the server uses it to verify. Because it's the same function, the server's check always agrees with what the player saw.
- **`solver.ts`:** breadth-first search over board states. Each state key is the filled holes plus the sorted (colour, position) pairs, so same-colour marbles collapse into one state. That gives a **proven minimum** par (searching up to 30 tilts and 250,000 states). `hintFrom` runs the same search from the player's current position to give the best next tilt.
- **`generator.ts`:** seeded random boards plus the quality filter described in §8.

### A solve, end to end
1. **Open:** the game loads with `GET /api/init`, which returns the board, your result if any, community stats, streak, hints so far and whether you've seen the tutorial. `POST /api/start` records your first-open time.
2. **Play:** physics run locally for instant animation. **Hint** calls `POST /api/hint` with your moves; the server replays them, solves from there and records the hint.
3. **Finish:** `POST /api/complete` sends only the move string. The server replays it, computes tilts, time, hints and stars, then atomically saves the first result. It updates the histogram, solver and hit-par counts, the leaderboard, your stats, streak and flair. Finally it **broadcasts the solve over Realtime** to every open card for that board (the jar, ticker and solver count update live).
4. **Share:** `POST /api/share` builds the spoiler-free scorecard and posts it as the player, as a reply under the pinned Scorecards thread.

### The daily rollover
The scheduler calls `ensureDaily(today)`:
1. Take the day's lock in Redis (with stale-lock takeover).
2. Generate the board and choose the Community Pick.
3. Create the post, then save the board.
4. Set the post flair, stickying today's post and unstickying yesterday's.
5. Mark the pick and award the Architect flair.

Then `postDailyRecap(yesterday)` edits yesterday's Scorecards thread into the final results and keeps it pinned. A per-day flag means it runs only once, and if it fails the flag is cleared so the next hourly run retries.

### Redis data model (`core/store.ts`)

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

---

## 15. Accessibility and polish

- **Colour-blind friendly:** every marble and its matching hole carry the same shape glyph (● ▲ ■ ◆) as well as the colour.
- **Accessible:** keyboard play (arrows/WASD, U, R), visible focus rings, `prefers-reduced-motion` support, live-region announcements ("Solved in 9 tilts", "A marble fell into a pit"), WCAG AA text contrast, and layouts that work down to 390px phones and up to desktop.
- **Sound and touch:** all sound is synthesized with the WebAudio API (rolls, clacks, plops, wins), and haptic patterns play on supported phones.
- **Handmade look:** a carved-walnut-and-brass board, Fraunces display type and Instrument Sans UI type. All graphics are drawn in code (CSS/SVG); there are no image or audio assets apart from the app icon.

---

## 16. Development

**Requirements:** Node 22 or newer, and a Reddit account with the Devvit CLI.

```bash
npm install
npm run login        # authenticate the Devvit CLI
npm run dev          # devvit playtest on your test subreddit (live reload)
npm run lab          # design lab: every screen with mock data in a normal browser
npm run test:unit    # engine, solver, daily rules, ranking, results text
npm run test:types   # TypeScript, client and server
npm run lint         # ESLint
npm run build        # Vite build of client + server into dist/
npm run deploy       # types + lint + build + devvit upload
```

> `devvit upload` uploads whatever is in `dist/` and doesn't build first. Use `npm run deploy` (or run `npm run build` before uploading).

**Stack:**
- Devvit Web 0.15.6
- React 19 and TypeScript
- Hono 4 on Node, with `@hono/node-server`
- Vite 6 and Tailwind 4
- Node's built-in test runner via `tsx`

**Layout:**
```
src/
  client/   splash.tsx (feed card), game.tsx (app), screens/, components/, lib/ (api, sound, haptics, swipe, realtime)
  server/   index.ts, routes/ (api, menu, scheduler, triggers), core/ (days, boards, native, flair, recap, store)
  shared/   engine, solver, generator, daily, tutorial, api types (+ tests)
devvit.json  post entrypoints, permissions, menu, triggers, scheduler, settings
```

---

## 17. Credits and license

- **Code:** © 2026 Madhavan20906, released under the [MIT License](LICENSE).
- **Fonts:**
  - Fraunces ([SIL Open Font License](https://github.com/undercasetype/Fraunces/blob/main/OFL.txt)) via `@fontsource-variable/fraunces`.
  - Instrument Sans (SIL Open Font License) via `@fontsource/instrument-sans`.
- **Graphics and sound:** all generated in code. There are no third-party game assets, copyrighted characters or Reddit logos.

Built in November and December 2026 for Reddit's daily game hackathon on Devpost.
