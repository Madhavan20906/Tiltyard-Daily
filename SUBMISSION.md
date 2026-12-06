# Tiltyard Daily — Devpost Submission Text

## Title
Tiltyard Daily — tilt the board, everything rolls.

## Short description
A daily tilt-maze for Reddit. Swipe to tilt a handmade wooden labyrinth and every marble on the board rolls at once. Sink each marble into its matching hole in as few tilts as possible — but moving one marble always moves the others, and black pits are waiting.

## Full description

**What is Tiltyard Daily?**

Tiltyard Daily is a daily tilt-maze puzzle built as a Devvit Web Interactive Post. Each day the community gets one hand-calibrated wooden labyrinth board. You swipe (or press arrow keys) to tilt the board in one of four directions — every marble rolls simultaneously until it hits a wall, the edge, or another marble. Each coloured marble must drop into a hole of its own colour. The puzzle is figuring out the order of tilts that herds all the marbles home at once.

**Daily content:**  
A new board posts every day at 00:00 UTC, generated fresh by a custom deterministic board generator and verified by a BFS solver that guarantees fairness and finds the true optimal par. Difficulty ramps Monday (Gentle, par 4–5) → Sunday (Gauntlet, par 9–13), so every day of the week feels different — just like the NYT crossword. Tiltyard Daily #1 is Monday, November 30, 2026.

**Community features:**  
- **The Workshop**: Any player can build their own board in an in-app editor — but you must beat your own board first to publish. The server verifies the solution, computes the true optimal par with the solver, and publishes the board as its own Reddit post credited to you (title and card name you as the architect). Meritocracy: you can't publish a board you haven't solved.
- **Community Pick**: Every day at rollover, the most-liked new community board is featured on the next daily post as a bonus round, credited to its architect, who receives "Architect" flair. Reddit upvotes + in-app likes curate them.
- **Marble Jar**: Every solve today drops a marble into a shared jar shown live on the post in the feed. It fills in real time (via Devvit Realtime) as people solve — collective joy visible without even opening the game.
- **Live solve ticker**: Right on the feed card, "u/name just sank it in 7 tilts" appears as people solve, with today's solver count and the share who hit par.
- **Leaderboard & Histogram**: See how you rank against all solvers, the distribution of tilt counts across the community, and "first to sink today: u/name."
- **Spoiler-free score comments**: "Comment my score as u/you" posts your stars, tilts vs par, streak and marble emojis (never the solution) from your own account, as a reply under the app's pinned Scorecards comment. At rollover that pinned comment becomes the day's final results, with everyone's scores beneath it.
- **Streak flair**: Your Tiltyard Daily streak appears as subreddit flair, and resets when a streak breaks so it is never stale. Mods can disable via settings.
- **Pinned daily results**: When a day ends, the app pins a results comment on its post: solvers, % hit par without hints, most common score, top 3 with times and 💡 marks, and a link to today's board.
- **Post flair**: Each daily is flaired with its difficulty (Gentle → Gauntlet); community boards and the hub get their own flair.
- **Join prompt**: The result card shows your streak and a separate one-tap Join (`reddit.subscribeToCurrentSubreddit`) so tomorrow's board lands in your feed. Reddit enables subscribing on a player's behalf once the app is approved; until then the button explains how to join from the subreddit.
- **Snoovatars**: On the leaderboard, the live solve ticker, "First to sink", and community board authors.
- **Archive**: Every past daily remains its own post, playable forever.

**Visual craft:**  
The board looks like a crafted wooden object — walnut frame, maple playfield with grain, raised wood-block walls, glossy enamel marbles with colour-blind glyphs, recessed holes with coloured brass rims, all on deep billiard-green felt. The board physically tilts in 3D with each swipe while marbles roll. Synthesized wooden clacks and a satisfying "plop". A 20-second playable tutorial gets new players into the game immediately. Full keyboard support and colour-blind accessibility (shape glyphs on every marble and hole).

**How it uses Devvit:**  
- **Interactive Posts**: Splash (inline feed, fast) and Game (expanded, full app) entrypoints
- **Redis**: Full game state, leaderboards, streaks, community boards, rate limits
- **Scheduler**: Daily board generation at midnight UTC + hourly safety re-run
- **Realtime**: Live marble jar count with drop animation
- **Reddit posts & comments**: Workshop boards become their own posts; score comments use `runAs:'USER'` and reply under an app-pinned Scorecards comment, following Reddit's user-action rules
- **Flair**: Streak + Architect user flair via `reddit.setUserFlair`; difficulty post flair via `reddit.setPostFlair`
- **Pinned comments**: the Scorecards comment is posted with `runAs:'APP'`, pinned with `distinguish(true)`, and edited into the final results at rollover
- **Settings**: Mod controls for streak flair, stickying, and workshop access
- **Menu actions**: Mod tools for posting daily boards and managing community picks
- **Server-side verification**: Every submitted solution verified via `replay()` — the client tilt count is never trusted

**Links:**  
- App listing: https://developers.reddit.com/apps/tiltyarddaily
- Demo subreddit: https://www.reddit.com/r/tiltyarddaily_dev
- Demo post: https://www.reddit.com/r/tiltyarddaily_dev/comments/1ycnz2t/
- GitHub: https://github.com/Madhavan20906/Tiltyard-Daily
- Demo video: [YouTube link, <60 seconds]

**New project:** Created during the submission period (November–December 2026).
