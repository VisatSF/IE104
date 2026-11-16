# Performance review — 2026-11-15

## Verified changes
- Explore reads selected review bodies and interaction records concurrently; each request still reads current interactions. No response TTL was added.
- Added and applied Post index {createdAt:-1,_id:-1}. Index inspection confirmed username/email unique indexes already exist.
- Shared concurrent identical public profile, nearby, activity, review and post reads on the client. Results are removed from the sharing map once requests settle; credentials remain part of its key.
- Feed append uses a Set instead of repeated linear scans. Saved IDs are derived with useMemo instead of an effect and a second render.
- Deleting a native post invalidates its restaurant detail cache, as creating a post already did.

## Verification
- Backend suite: 62/62 passed after query changes.
- Frontend build passed; lint exited successfully with existing warnings.
- Live localhost HTTP reads after changes: Explore 289 ms and 354 ms; featured 3 ms twice; map 44 ms including reading the response body. All returned 200. Explore creates a new random session on each request, so these measurements are not a controlled identical-page before/after benchmark.

## Remaining limits
- No authenticated session was used: /auth/me and login have not been benchmarked in this pass. Authentication continues reading the current user rather than using potentially stale authorization data.
- Cold startup, intermittent Atlas/network delays, sustained concurrency and uploads require separate measurements. Warm HTTP timings do not establish a latency guarantee.
- Existing cache freshness policies remain unchanged. Restart preloads snapshots; snapshot age and refresh behavior warrant further work if stronger freshness guarantees are needed.
- The map library remains a large lazy-loaded bundle; image assets and full unpaginated API reads can remain expensive. No image quality, API fields, limits or business ranking rules were changed.
- This is a focused review of routes, controllers, models, cache and frontend request/feed behavior, not a claim that every UI path has been manually exercised.
