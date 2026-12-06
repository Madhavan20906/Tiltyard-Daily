# Tiltyard Daily: Devpost submission text

## Title
Tiltyard Daily: tilt the board, every marble rolls.

## Short description
A daily tilt-maze for Reddit. Swipe to tilt a wooden labyrinth and every marble rolls at once. Sink each one in its matching hole in as few tilts as possible, but moving one marble always moves the others, and black pits are waiting.

## Full description

**What is Tiltyard Daily?**

Tiltyard Daily is a daily tilt-maze puzzle built with Devvit Web. Every day at 00:00 UTC the subreddit gets one new board, and everyone plays the same one.

- **How it plays:** swipe (or use the arrow keys) to tilt the board in one of four directions. Every marble rolls at the same time until it hits a wall, the edge or another marble.
- **The goal:** sink each coloured marble into a hole of its own colour, in as few tilts as possible. A marble rolls straight over holes of other colours. Pits swallow anything.
- **What makes it a puzzle:** finding the order of tilts that herds every marble home together.

**Calibrated daily content**

- **Generation:** each daily is made by a seeded board generator and kept only if a breadth-first-search solver proves it solvable.
- **Quality filter:** its proven-optimal par must fall inside that weekday's range, and its best line must use at least 3 directions. A quality score then picks the board with the clearest, most interesting line.
- **Weekly ramp:** difficulty climbs from Monday (Gentle: 6×6, 2 marbles, par 4–5) to Sunday (Gauntlet: 8×8, 4 colours, 3 pits, par 9–13).
- **Length:** a Monday takes about a minute; a Sunday takes real thought. Tiltyard Daily #1 was Monday, 30 November 2026.

**Intuitive onboarding**

- **Before playing:** the feed card explains the game in one line and shows the date, difficulty, par and live activity.
- **Tutorial:** first-time players get a skippable 20-second tutorial with two tiny boards: "swipe to tilt, get the marble into its hole", then "every marble rolls at once, avoid the black pit".
- **Accessibility:** colour-blind shape glyphs on every marble and hole, full keyboard play, reduced-motion support and screen-reader announcements.

**Focused gameplay, fair to the last tilt**

- **Score:** the number of tilts in your winning line. Tilts that move nothing don't count, and undone tilts are removed. Par is the proven minimum.
- **Stars:** ★★★ for par with no hints, ★★ within par + 2 (the most any hinted solve can earn), ★ otherwise.
- **Hints:**
  - Each hint shows the best next tilt from your current position. The server works it out from your actual moves.
  - The server counts every hint per player per board, and the count never goes down, so reloading or switching devices doesn't reset it. A hint at a dead end is free.
  - A hinted solve gets a 💡, doesn't count toward "hit par", and ranks after every hint-free solve.
- **Time:** measured by the server from your first open of the board to your winning tilt. The device's clock is never used. A solve with no server start record shows "—" and ranks after verified times.
- **Ranking:** hint-free first, then fewest tilts, then fastest verified time, then username, all packed into one numeric score.
- **Verification:** the server replays every submitted move list on the stored board with the same engine the client uses. Only your first solve counts (saved atomically); later plays are practice.
- **Streaks:** only live-day solves count, with a 15-minute grace after midnight. Archive boards stay playable forever but never backfill a streak.

**Clear end states and re-engagement**

- **The result card:** shows stars and verdict, tilts, server-measured time, undos, hints and rank, plus your 🔥 streak and a clean-solve stamp.
- **Community context:** a histogram of everyone's scores, solvers, % who hit par, the first solver, and a countdown to the next board.
- **Next steps:** Comment my score, Join the subreddit, Leaderboard, Practice again, or Build a board.

**Reddit-native features**

- **Flair:**
  - "🔥 N-day streak" user flair, reset automatically when a streak breaks, with an "Architect" title for Community Pick authors.
  - Every daily is flaired with its difficulty (Gentle to Gauntlet, coloured green to near-black). Community boards and the hub ("The Yard") get their own flair.
- **Comments:**
  - "Comment my score as u/you" posts a spoiler-free scorecard (stars, tilts vs par, streak, marble colours, never the solution) from the player's own account, as a reply under a Scorecards comment the app pins on each board.
  - At rollover, that pinned comment is edited into the day's final results: solvers, % hit par without hints, most common score, top 3 with times and 💡 marks, and a link to the new board. Everyone's scores stay beneath it.
- **Snoovatars:** on the leaderboard, beside the live solve ticker, next to "First to sink", and on community board authors.
- **Streaks:** on the post card, the result card, comments, stats and flair.
- **Live feed card (Realtime):** a marble jar fills as people solve, a ticker shows "u/name just sank it in 7 tilts", and the solver count rises without reloading.
- **Posts:** the daily is posted, flaired and stickied automatically (yesterday's is unstickied). Community boards become real Reddit posts. The hub, "The Yard", holds the archive.
- **Join:** a separate Join button (`reddit.subscribeToCurrentSubreddit`) puts tomorrow's board in your feed. Reddit enables subscribing on a player's behalf once the app is approved; until then the button explains how to join from the subreddit.

**Community creation: the Workshop**

- **Building:** anyone can build a board (5×5 to 8×8, walls, pits, up to 6 marbles in 4 colours) and publish it as its own post.
- **Publishing checks:**
  - You must beat your board first, and the server replays your solution to confirm it.
  - The solver computes the true par (and tells you if it found a shorter line than yours). Par must be at least 3.
  - Limits: 5 boards per player per day, and titles of 3–40 characters with no links.
- **Likes:** players like boards (you can't like your own).
- **Community Pick:** every day, the most-liked board from the last 72 hours becomes the bonus round on the new daily post, and its author earns the Architect flair title.

**Visual craft**

- **The board:** looks like a crafted object, with a walnut frame, maple playfield with grain, raised wood-block walls, glossy enamel marbles and recessed brass-rimmed holes, all on billiard-green felt.
- **Motion:** the board tilts in 3D with each swipe, and swipes made during an animation are queued.
- **Sound and touch:** synthesized wooden clacks, rolls and a satisfying plop, plus haptics on phones.
- **No image or audio files:** everything is drawn and synthesized in code.

**How it uses Devvit**

- **Interactive posts:** a fast splash entrypoint (the feed card) and a full game entrypoint.
- **Redis:** game state, first results, leaderboards (sorted sets), histograms, server-side hints and start times, streaks, community boards, likes and rate limits.
- **Scheduler:** daily rollover at 00:00 UTC, plus an hourly idempotent safety run. Daily creation is locked, with stale-lock takeover.
- **Realtime:** live jar, ticker and solver count on every open card.
- **Reddit API:**
  - `submitCustomPost`, sticky and unsticky.
  - `submitComment` with `runAs: 'USER'` (scores) and `runAs: 'APP'` (pinned thread), with `distinguish(true)` to pin and `edit` for the final results.
  - `setUserFlair` and `setPostFlair`.
  - `getSnoovatarUrl`.
  - `subscribeToCurrentSubreddit`.
- **Menu actions:** a mod health check (re-applies and reads back flair, makes sure results are pinned), post today's board, create the hub, recount stats, remove a board from picks, and build a board (everyone).
- **Settings:** streak flair, stickying, and community boards on or off.
- **Triggers:** on install, the app creates the hub and today's board.

**Links**
- App listing: https://developers.reddit.com/apps/tiltyarddaily
- Demo subreddit: https://www.reddit.com/r/tiltyarddaily_dev
- Demo post (The Yard hub): https://www.reddit.com/r/tiltyarddaily_dev/comments/1ycnz2t/
- GitHub (MIT licensed): https://github.com/Madhavan20906/Tiltyard-Daily
- Demo video: [YouTube link, under 60 seconds]

**New project:** created during the submission period (November–December 2026).
