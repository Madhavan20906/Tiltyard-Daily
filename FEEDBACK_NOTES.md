# Tiltyard Daily — Devvit Platform Feedback Notes

This file tracks platform observations, bugs, API discoveries and suggestions encountered while building Tiltyard Daily. Submitted with the Developer Satisfaction Survey for the $200 Feedback Award.

## API surface

### @devvit/web/server
- `reddit.submitCustomPost` with `runAs:'USER'` requires `userGeneratedContent` — not immediately obvious from docs. Suggest adding a note to the submitCustomPost type signature.
- `redis.hSetNX` behaviour as an idempotency lock works well for the daily rollover. Would benefit from a TTL option.
- No batch Redis operations (pipelining/transaction) beyond watch/multi/exec — these would help with the leaderboard/stats update path that currently does 4–6 sequential hSet/zAdd calls per game completion.
- `scheduler.runJob` with `cron` only available inside `scheduler.tasks` in devvit.json — dynamically scheduled jobs via `runJob` only support `runAt`, not `cron`. Suggest clarifying in docs.
- `reddit.setUserFlair` requires `subredditName` explicitly — the server already knows its subreddit from `context.subredditName`, so a default would be a nice DX improvement.
- `realtime.send` has no documented size limit per message. Would help to have that in the type definition or docs.

### @devvit/web/client
- `requestExpandedMode` event parameter: unclear whether the raw DOM `MouseEvent` works or if only Devvit-wrapped events do. Needed trial and error.
- `addWebViewModeListener` has no cleanup return value — had to track whether it was registered manually.
- No way to know if the current user is subscribed to the subreddit — needed to skip the "subscribe" prompt logic.
- `showLoginPrompt()` has no callback or promise — no way to know if the user logged in. Suggest adding an async variant.
- `connectRealtime` disconnect callback fires even on clean unmount — distinguish intentional vs. error disconnects would help avoid unnecessary reconnect loops.

### devvit.json
- `scheduler.tasks` cron string format: not documented whether it uses UTC. Assuming UTC based on behaviour. Confirm in docs.
- `post.entrypoints.*.styles.height` vs top-level `height` — the nesting was confusing. The `height: 'tall'` goes at the entrypoint level, not inside `styles`.
- `marketingAssets.icon` path is relative to the project root but this isn't stated in schema descriptions.

## Developer experience

- `devvit playtest` hot-reload sometimes requires a full page refresh for server-side changes. Would be helpful to show a "server changed" indicator.
- Error messages from the platform in playtest mode don't always include stack traces for server handler errors — harder to debug than a plain Node server.
- The schema at `developers.reddit.com/schema/config-file.v1.json` helped enormously for validating devvit.json. Suggest linking to it from the docs more prominently.
- Type definitions in `node_modules/@devvit/*` are the most accurate reference — often more up-to-date than the hosted docs. Docs should be regenerated from types.

## Suggestions

1. **Batch Redis**: a `multi()` pipeline that returns a typed array of results would greatly simplify the complete-game handler.
2. **Realtime presence count**: built-in `getPresence(channel)` to show concurrent viewers without custom tracking.
3. **Post metadata access**: the ability to read vote count / comment count on the current post from server context.
4. **User subscription status**: `context.isSubscribed` boolean for personalising the subscribe prompt.
5. **Scheduled job status**: a way to query whether a scheduled task ran successfully for observability.
