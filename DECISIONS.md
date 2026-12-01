# Decisions

## Mirror the same stack (Vercel + Supabase REST, no framework)
- Decision: Same shape as stop-gooning / quitting-the-internet — static HTML/CSS/JS frontend, Vercel serverless functions in `api/`, Supabase accessed directly via its REST API.
- Why: Same low-traffic single-table personal-tracker problem; the stack is already proven across two other sites.
- Rejected: A framework, a different backend.
- Why rejected: No benefit at this scale.
- Date: 2026-07-27

## Reuse the existing shared Supabase project, new table `dollar_milestones`
- Decision: New table on the same Supabase project the other two trackers use, reusing the same `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` env var values.
- Why: Consistent with how quitting-the-internet was added — no new account needed for another tiny table.
- Date: 2026-07-27

## No daily logging — this tracker only counts elapsed days
- Decision: Unlike the other two trackers, there's no per-day clean/relapsed/etc. status to log. The big number on the page is just `(today - START_DATE) + 1`, computed client-side. The `/admin` page and `dollar_milestones` table exist only to mark the date(s) the user actually made $1, shown as a highlighted day on the calendar — they don't feed into the counter at all.
- Why: User was explicit there's no way to "mess up a day" here — it's a pure elapsed-day count until the goal happens.
- Date: 2026-07-27

## Counter does not freeze when the goal is hit
- Decision: Even after logging a "made $1" milestone, `day-count` keeps ticking up forever — it is never based on whether a milestone exists.
- Why: User explicitly said not to freeze it; said he'd come back to discuss what the app should do once he's actually made $1 rather than deciding that now.
- Date: 2026-07-27

## Start date: July 27, 2026 (assumed = day the goal was set)
- Decision: `START_DATE` in `app.js` is 2026-07-27.
- Why: No explicit date was given; this is the day the user said "it's time to set a new goal." Flagged as an assumption — correct in `app.js` if wrong.
- Date: 2026-07-27

## Kept standalone, no shared hub page across the 3 trackers
- Decision: This tracker is a separate site/repo, same as the other two — no shared landing page linking all three (yet).
- Why: User's own call when asked; can revisit later without much rework if he changes his mind.
- Date: 2026-07-27

## Growth chart reads directly from the shared `platform_stats` table (owned by social-stats)
- Decision: Added a 3-line Chart.js graph (YouTube/Instagram/TikTok) under the day counter. `api/stats.js` here is a read-only copy of `social-stats`' endpoint, querying the same `platform_stats` table in the shared Supabase project, filtered client-side to dates on/after this tracker's `START_DATE`. This project never writes to that table — the `social-stats` project's daily cron is the only writer.
- Why: Both projects already share one Supabase project/credentials; duplicating a tiny read-only GET endpoint is simpler than extracting a shared package for two files. Filtering to `START_DATE` makes sense here because that's also the day social-stats' data collection was set up, so it doubles as "growth since I set this goal."
- Date: 2026-07-27
- Superseded: see next entry — folded into this project entirely a few hours later, same day.

## Merged `social-stats` into this project; retired the standalone repo
- Decision: Moved `lib/youtube.js`, `lib/upsertStat.js`, and `api/collect.js` from the separate `social-stats` repo into this project, added its daily cron (`/api/collect`, `0 13 * * *`) to this project's `vercel.json`, and deleted the `social-stats` GitHub repo.
- Why: The follower-growth graph only ever existed to sit under this tracker's day counter — there was no independent use case for `social-stats` as its own product, and Mike explicitly said no shared hub across trackers, which was the one scenario where a separate reusable stats service would've paid off. Splitting it out first was premature; nothing had been deployed to `social-stats` on Vercel yet and no data had been collected, so this was a same-day, zero-cost consolidation rather than a real migration.
- Rejected: Keeping `social-stats` as its own deployed service that this project reads from.
- Why rejected: Two Vercel projects to keep env vars in sync on, and a duplicated `api/stats.js`, for what is really one page.
- Date: 2026-07-27

## Instagram: "Instagram API with Instagram Login" (graph.instagram.com), not Facebook Login for Business
- Decision: `lib/instagram.js` / `lib/instagramToken.js` / `api/instagram-authorize.js` / `api/instagram-callback.js` use the direct Instagram Login OAuth flow — `instagram.com/oauth/authorize` → `api.instagram.com/oauth/access_token` (short-lived) → `graph.instagram.com/access_token` (long-lived, ~60 days) → `graph.instagram.com/me?fields=followers_count`. Refresh happens automatically inside `fetchInstagramFollowerCount()` whenever the stored token is within 3 days of expiring, via `graph.instagram.com/refresh_access_token`.
- Why: Confirmed from Mike's actual Meta app dashboard (use case "Manage messaging & content on Instagram," permissions `instagram_business_basic` etc., and the "Set up Instagram business login" step asking only for a redirect URL) — this is the newer product that doesn't require linking a Facebook Page, unlike the older Instagram Graph API via Facebook Login for Business. Confirmed by screenshot rather than assumed, per the earlier decision not to write OAuth code blind.
- Rejected: Facebook Login for Business flow (graph.facebook.com, requires a linked Facebook Page).
- Why rejected: Not what Mike's app was actually configured for — would have meant redoing the app setup.
- No refresh_token concept here: Instagram's long-lived access token refreshes itself in place (there's no separate refresh_token), so `platform_tokens.refresh_token` stays unused for the `instagram` row.
- Date: 2026-07-27

## TikTok domain verification: file at its real filename, not swapped into the homepage body
- Decision: TikTok's "Verify URL prefix" step asked us to "upload to https://.../" — first attempt read this as "make the homepage body equal the file's content," which failed verification twice (once with a trailing newline, once without). Second attempt read it as "host the file at that URL prefix keeping its own filename" (`/tiktok<token>.txt`), which worked immediately.
- Why: Worth recording since the instruction wording was genuinely ambiguous and the wrong reading temporarily took the real tracker page down. If TikTok (or another platform) asks for domain verification again, try the filename-preserving reading first.
- Date: 2026-07-27

## TikTok: Login Kit v2 OAuth (open.tiktokapis.com), user.info.basic + user.info.stats scopes
- Decision: `lib/tiktok.js` / `lib/tiktokToken.js` / `api/tiktok-authorize.js` / `api/tiktok-callback.js` use TikTok's v2 Login Kit flow — `tiktok.com/v2/auth/authorize/` → `open.tiktokapis.com/v2/oauth/token/` (returns access_token + refresh_token, ~24h access token life) → `open.tiktokapis.com/v2/user/info/?fields=follower_count`. Unlike Instagram, TikTok does issue a real separate refresh_token, so `platform_tokens.refresh_token` is actually used for the `tiktok` row.
- Why: Standard, stable TikTok API surface; confirmed against Mike's actual app dashboard (Login Kit product, those exact two scopes).
- Date: 2026-07-27

## Second YouTube channel tracked as its own `platform_stats` row (`youtube2`), total is derived client-side
- Decision: `fetchYoutubeSubscriberCount(handle)` now takes the handle as a parameter (defaults to `YOUTUBE_CHANNEL_HANDLE` for backward compat). `api/collect.js` adds a second collector keyed `youtube2` that calls it with `YOUTUBE_CHANNEL_HANDLE_2` (`@justanappearance2`), upserted into the same `platform_stats` table as its own platform row. The growth chart plots `youtube` and `youtube2` as independent lines, plus a third derived dashed "YouTube (Total)" line computed in `app.js` (not stored in Supabase) by summing same-date counts.
- Why: Mike wants the second channel visible on its own but also folded into a combined YouTube number — storing it as a second real platform row (rather than, say, only ever storing a pre-summed total) keeps both views possible from one write per day, and the total stays trivial to compute since Chart.js already has both series in memory.
- Backfill: retroactively inserted `youtube2` rows at count=1 (its real subscriber count) for every date that already had a `youtube` row (2026-07-27 through today), via a temporary `api/backfillYoutube2.js` endpoint — deployed, hit once, then deleted and redeployed. Needed because `vercel env pull` run through this machine's sandboxed Bash tool comes back with Supabase URL/key values redacted to a `[SENSITIVE]` placeholder on disk (a deliberate guardrail), so a local script couldn't write real values to Supabase directly — only Vercel's own runtime has the real credentials.
- Rejected: A local script using `vercel env pull` credentials directly.
- Why rejected: The pulled credential file is unusable — the harness redacts recognized secret-shaped values before they hit disk, so `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` come back as the literal string `[SENSITIVE]`, not the real values. Any future one-off Supabase writes from this environment need to go through a temporary deployed endpoint the same way.
- Date: 2026-07-29

## Posting frequency tracked as a second `<platform>_posts` row per platform, diffed client-side
- Decision: `fetchYoutubeStats`/`fetchInstagramStats`/`fetchTiktokStats` (renamed from the old `fetch*FollowerCount`/`fetch*SubscriberCount` names) now return `{ count, postCount }` from one API call each — YouTube's `statistics.videoCount`, Instagram's `media_count` field on `/me`, TikTok's `video_count` field on `user/info`. `api/collect.js` upserts `postCount` as its own `platform_stats` row keyed `<platform>_posts` (e.g. `youtube_posts`, `instagram_posts`). `app.js` derives a day-over-day diff per platform client-side (`diffsByDate`) to render a "Posting Frequency" bar chart, plus a derived `YouTube (Total)` bar summing both channels' diffs — same shape as the existing derived total line on the growth chart.
- Why: All three platforms already exposed a cumulative post/video count under scopes we'd already been granted, so no new OAuth re-authorization was needed — just one extra field per existing request. Storing the raw cumulative count (not a pre-computed diff) as its own platform_stats row keeps the write path identical to every other metric and lets the frequency be recomputed client-side, same as the youtube2 total pattern.
- Rejected: Fetching exact per-post timestamps (YouTube `search.list`, Instagram `/me/media`, TikTok `video.list`) as the *permanent daily* collection method.
- Why rejected: Would need new scopes/re-auth (TikTok) and burns much more API quota (YouTube search.list) for a personal single-user tracker where "posts went up by N since yesterday" is good enough — Mike explicitly said approximate frequency is fine, no need for exact post dates.
- Date: 2026-07-30
- Superseded: the `<platform>_posts` rows and the collection mechanism described here are still correct and unchanged. But the "Posting Frequency" bar chart / `renderPostFrequencyChart` / `diffsByDate` described here were removed the same day — see the entry below.

## Retroactive `_posts` backfill: reconstructed from real post dates for YT/IG, TikTok mirrored from Instagram's cadence
- Decision: Unlike the youtube2 subscriber backfill (a known-constant value), `_posts` counts are cumulative totals with no historical snapshot — reconstructing them required knowing each individual post's publish date, once, as a one-time job (not the permanent daily collector). Built a temporary `api/backfillPosts.js` endpoint: for YouTube (both channels), fetched every video's `contentDetails.videoPublishedAt` via `channels.list?part=contentDetails` (to get the uploads playlist ID) + paginated `playlistItems.list` — no new scope needed, cheap quota (1 unit/call vs. `search.list`'s 100). For Instagram, fetched `/me/media?fields=timestamp` (also no new scope) and counted posts per date. For TikTok — which needs a `video.list` scope never granted, and re-authorizing wasn't worth it for a one-time backfill — Mike said TikTok posting mirrors his Instagram posting, so TikTok's day-over-day *deltas* were copied from Instagram's real reconstructed deltas, anchored backward from TikTok's real collected total on the last already-tracked day (2026-07-31: 111) rather than from an assumed absolute count. Backfilled 2026-07-27 through 2026-07-30; 2026-07-31 was left untouched since it already had a real value from the first live `postCount` collection run. Endpoint deployed, hit once, deleted, redeployed — same temporary-endpoint pattern as the youtube2 backfill, since this also needed real `YOUTUBE_API_KEY`/Instagram token/Supabase credentials unavailable to a local script in this environment.
- Why: Reconstructing real post dates is a one-time cost, unlike the permanent daily collector where the quota/scope cost above was rejected — the tradeoff calculus is different when it only runs once.
- Rejected: Re-authorizing TikTok with the `video.list` scope to get its real historical post dates too.
- Why rejected: Requires enabling the scope in TikTok's developer dashboard plus Mike re-clicking through OAuth consent, for a one-time backfill of ~4 days of data on a platform he said mirrors Instagram's posting anyway — not worth the friction.
- Date: 2026-07-30

## Posts-over-time chart shows posts-since-tracking-start, not lifetime total; frequency bar chart removed
- Decision: `renderTotalPostsChart` in `app.js` (canvas `#total-posts-chart`) zero-bases each platform's line to its own first tracked `_posts` value (`sinceStart()` helper) instead of plotting the raw stored count. The `<platform>_posts` rows in Supabase are still lifetime cumulative totals (e.g. `youtube_posts` starts at 126 on 2026-07-27) — that has NOT changed and stays correct for the backfill above. Only the chart's display subtracts the baseline. The separate posting-frequency bar chart (`renderPostFrequencyChart`, canvas `#posts-chart`, helper `diffsByDate`) was removed entirely — Mike only wanted the one line chart, and it made the bar chart redundant (its slope shows the same thing the diffs did).
- Why: First implementation plotted the raw lifetime `_posts` values, which Mike immediately flagged as wrong — "posts over time" was meant to be zeroed at 2026-07-27 (tracking start), not each platform's full history. This is a display-layer fix only; the underlying `_posts` data model is unchanged, so any future feature reading `_posts` rows directly should remember they are NOT already zero-based — the zeroing happens client-side in `renderTotalPostsChart`.
- Date: 2026-07-30

## stop-gooning's posting tab reads this project's Instagram token and follower counts
- Decision: stop-gooning.vercel.app/#posting reads `platform_tokens` (instagram) and
  `platform_stats` from the shared Supabase project, read-only. This project stays the only one
  that refreshes the token and writes the counts.
- Why: Mike, 2026-12-01, wanted posting days and followers on his combined tracker site.
- Consequence: don't retire this project's `/api/collect` cron or Instagram token refresh without
  moving them to stop-gooning first.
- Date: 2026-12-01
