# Nex Süper Lig

The Match Center reads `/api/nex` for standings, fixtures and results. The squad tab requests `/api/nex?view=roster` when selected. The server reads https://nexleagues.com/api/public/teams/ALT/feed for nex-super-lig season 2026 and preserves generatedAt. No API credential is required.

- The standings retain the source's ranks (including ties), points and goal totals.
- The league feed returns only ALTAIR’s home and away matches. Visitors can filter the club’s fixtures and results by matchday and opponent.
- Match detail links go to the official Nex match page. Dates are displayed in Europe/Istanbul time.
- Completed matches with valid scores appear under results. A live score is not treated as a final result.
- On demand, each feed revalidates after five minutes and shares concurrent fetches. Visible league and squad tabs poll automatically. After an upstream error the server allows a retry after one minute.
- An upstream outage preserves the last successful response held by that server instance and its original timestamp. A cold instance reads the packaged verified squad or ALTAIR match backup and reports its original timestamp as stale. If both sources are unavailable, it returns HTTP 503 and Retry-After. Refresh the temporary backup with `node scripts/update-nex-snapshot.mjs`. The UI also retains the last response received during the session.

Version 1 revision 2 includes the current roster, season statistics and team form. The roster and league share concurrent requests. Only individual match history still requires public HTML on revision 2. See server/nex/teamFeed.js for JSON validation and test/nex.test.js for API and cache coverage. Only COMPLETED matches with valid scores become results.

## Player profiles

Player profile URLs remain stable (`vpg-<id>`). `#vpg` and `#nex` select separate performance panels and survive refresh. `/api/nex-player?id=<vpg-id>` resolves verified provider-ID links in `server/nex/playerLinks.js`. Each link uses the player's public platform account. The same link supplies the club portrait on Nex roster and leader cards. Unlinked accounts keep their own Nex profile link.

Nex summary statistics come from ALTAIR's roster with the explicit `league=nex-super-lig&season=2026` scope. Join roster and season records by publicSlug. Former players remain available in linked profiles only. Reject truncated feeds and duplicate identities. Missing source statistics stay `null` and display as `—`; they are not interpreted as zero. Partial evidence totals are labeled. The roster view links verified identities to their local Nex performance tab and other players to their public Nex profile.

The recent-match list is sourced from the specific Nex player's public statistics page, then intersected with the current Nex league's completed ALTAIR matches. Team fixtures alone never establish a player's participation. The source exposes recent history, so this is labeled **Recent Matches**, not an exhaustive career log. Unknown source markup or an unavailable match history shows a separate warning and an official profile link while retaining roster statistics. Future markup changes may require updating `playerParser.js`.
