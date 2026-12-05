# Mobile app shell — design

Date: 2026-12-05 · Status: approved direction, design awaiting sign-off · Owner: ALTAIR site

## Intent

On phones the site feels nested and complicated: the home page stacks ten sections (about 10.5 screens at 390 px), the match centre nests three levels of tabs, facts repeat (league position in the status strip and the table; social channels in the broadcast section and the footer), and the footer alone is longer than a screen. The problem is purely design, not data or performance.

The goal is a phone experience that is simple, obviously organised and feels made for a phone. It serves two audiences equally: people who follow the team (players, viewers) and people meeting the club for the first time (prospective players, sponsors).

The desktop site is not part of this work. Wide-screen layout is a separate, later project.

## Goals

- Five places, always one tap away, from a bottom tab bar: **Home · Matches · Squad · Play · Club** (Turkish: Ana sayfa · Maçlar · Kadro · Oyna · Kulüp).
- Home answers "what is happening now" in about one and a half screens, after a one-line "who we are" for newcomers.
- Every screen has one idea per block and at most one choice row; no nested tab levels.
- Same URLs as today on both layouts (a phone and a desktop opening the same link land on the same content), plus one new route for Club.

## Non-goals

- No change to the desktop layout (wider than 900 px).
- No change to Penalty Arena gameplay, art or rules (the painted 2D game stays; see the rejected 3D attempt). Only the page around it on phones.
- No change to Builder logic; its phone layout already works and keeps its own page.
- No new data sources, APIs, or analytics events beyond what already exists.
- No visual rebrand: Atlas colours, type (Archivo), the ALTAIR-blue star rule and the "no boxed tiles" direction stay.

## Anti-goals (would count as failure even if it works)

- The phone UI ends up re-importing the old layered rules and drifts back into overrides (the current 48 breakpoints across 71 CSS files and the legacy `mobile.css` / `responsive.css`).
- Anything a phone visitor can reach today becomes unreachable (club story, jersey, honours, partnerships, broadcasts, language switch, Discord).
- Boxed tiles and card grids. Lists and editorial blocks only (borderless rows, light rules, gradients).
- The desktop site changes appearance as a side effect.

## Constraints

- React 19 + Vite, client-rendered with `createRoot` (no hydration; SEO prerender is a static placeholder), so choosing the layout at runtime is safe.
- Routing lives in `src/app/routes.js` (`ROUTE_DEFINITIONS`, TR/EN paths); `App.jsx` picks a page by `route.name` and renders the home sections through `DeferredSection`.
- Data comes from existing hooks: `useMatchCenterData` (next match, results, standings, fixtures), `useVpgRoster` / `useSquadStats` / `useNexData` (squads), the penalty leaderboard via `/api/penalty`, honours/jersey/partnership content modules, and `getMessages` for copy. These are shared, not duplicated.
- Global CSS is imported statically in `App.jsx`; legacy rules sit partly in `@layer legacy` and partly unlayered under `.site`. Some legacy selectors are unscoped (`.vpg-table`, element selectors).
- TR and EN must both work; Turkish is the default locale.
- Accessibility baseline already enforced by `test:a11y`: 44 px touch targets, one `h1` per page, focus-visible outlines, reduced motion respected.

## Approaches considered

1. **Separate mobile layer (chosen).** At ≤ 900 px the app renders a new mobile shell (bottom tab bar + small, purpose-built screens). The desktop tree is untouched. Data hooks, content modules and copy are shared; only presentation is new. *Trade-off:* each piece of content has two presentations; a new section later needs a phone view as well. Chosen because it delivers the simplicity reliably and cannot regress desktop.
2. **Restyle the existing pages with CSS.** One UI, but it adds another layer on top of the layered overrides that caused the problem. Rejected: likely to drift back to today's state.
3. **Rewrite all components mobile-first.** One UI and a clean base for the wide-screen work, but the largest effort and it rewrites the desktop the user is happy with. Rejected for now; may be revisited when the wide-screen project is scoped.

## Design

### Layout switch

- A single `useIsMobileLayout()` hook based on `matchMedia("(max-width: 900px)")`, read before first render and updated on change, chooses `MobileApp` or the existing `AppShell` tree.
- Portrait tablets (768–820 px) get the mobile shell; landscape tablets (≥ 1024 px) and desktops keep today's site.
- Rotating or resizing across 900 px swaps trees in place and keeps the current route.

### Shell

- **Top bar** (slim, not sticky-heavy): page title on tab roots ("MAÇLAR", "KADRO"…), the ALTAIR mark on Home, and a back arrow on detail pages (player profile, match detail and anything reached from Club).
- **Bottom tab bar**, fixed, five items with icon + label, 58 px plus `env(safe-area-inset-bottom)`.
  - The active tab is marked in ice blue.
  - Tapping the active tab scrolls that screen to the top.
  - The tab bar hides while the on-screen keyboard is open (penalty ID field, builder name, partnership form).
- No hamburger menu in the mobile shell.
- No long footer. The legal links, copyright and social links live at the end of the Club screen.

### Screens

**Home** (`/tr`, `/en`)

1. **Intro:** logo mark, the motto "BİRLİKTE oynarız, BİRLİKTE kazanırız.", a one-line club description, then two actions side by side:
   - "Bize katıl": Discord, opens in a new tab. Outline style, so "Twitch'te izle" below stays the only filled button.
   - "Bizi tanı →": links to Club.

   The user decided the join action belongs on Home, because prospective players are one of the two audiences.
2. **Next match:** competition, both teams, kick-off in Turkey time, the countdown (days / hours / minutes) and one primary action, "Twitch'te izle".
3. **Last match:** one row with the opponent and the result word.
4. **League position:** one row, e.g. "7 · ALTAIR eSports · 66 p", with "Tüm tablo →" opening Matches → Standings.

Loading, stale and unavailable states reuse the match-centre states. They keep the block height so nothing jumps.

**Matches** (`/tr/maclar`, `/en/matches`)

- One competition picker: a single "VPG · Elite B ▾" button opening a sheet that lists leagues and organisations together (VPG Elite B, VPG European Pro Series, Nex Leagues, and the EML archive as a past season).
- Under it, one segmented control: Puan / Fikstür / Sonuçlar.
- **Standings:** columns #, team, O, AV, P. The ALTAIR row is highlighted, and the list opens scrolled so the ALTAIR row is visible. The "all columns" toggle stays as a small secondary action. Source link and updated time go in one muted line at the end.
- **Fixtures and results:** compact rows. Tapping a row opens match detail.

**Match detail** (`/tr/maclar/:slug`): the existing match detail content, restyled as a single column under a back bar.

**Squad** (`/tr/kadro`, `/en/squad`)

- Segmented control VPG / Nex Leagues.
- One list grouped by position: Kaleciler, Defans, Orta saha, Hücum.
- Each row shows a small portrait (the 360 px WebP), the gamertag, the role in words, and the player's single standout number.
- The standout number is the stat the player leads the team in. Without a team lead, it is matches played.
- Tapping a row opens the player profile.
- The cards/table toggle and the position jump bar go away on phones.

**Player profile** (`/tr/oyuncular/:slug`): portrait, name, role, season stats as a two-column list, and the match log as compact rows, all under a back bar.

**Play** (new tab root; served at `/tr/oyna` and `/en/play`)

- Penalty Arena as a large stadium image with the tagline and an "Oyna" button. The button goes to the existing `/tr/penalti` page.
- FC27 Builder as one row linking to `/tr/builder`.
- A compact top-3 "this week" leaderboard from the existing penalty API, hidden when the API returns no ranking. No placeholder names.
- Penalty and Builder pages render inside the mobile shell with their existing content. The game is unchanged.

**Club** (new; `/tr/kulup`, `/en/club`)

Short blocks in this order, each with one link to the full content:

1. Story: "Tek arma, ortak sorumluluk", two sentences, "Hikâyemiz →".
2. Honours: 10× BRFC, 5× EML Gece, ProLeague Avrupa Ligi finalist, "Tüm başarılar →" to `/tr/basarilar`.
3. Jersey: front image and colours, "Formayı gör →".
4. Partnerships: one line, "Markalar için →" to `/tr/partnerlik`.
5. Follow: Twitch, Instagram, YouTube, Discord as one row of labelled links.
6. Language: TR / EN.
7. Legal links and copyright.

"Hikâyemiz" and "Formayı gör" open full-screen detail views inside the Club tab:

- `/tr/kulup#hikaye` shows the full club identity text.
- `/tr/kulup#forma` shows the front/back jersey and the details table.

These reuse the existing content and copy.

**Honours, Partnerships, News, 404:** existing content in a single column inside the shell under a back bar, with the Club tab active.

### Route changes

- Add `club` (`kulup` / `club`) and `play` (`oyna` / `play`) to `ROUTE_DEFINITIONS`.
- On desktop:
  - `/tr/kulup` scrolls to `#identity` on the home page.
  - `/tr/oyna` opens the existing Penalty page.
  - Existing desktop URLs and hashes keep working.
- On phones, legacy home hashes (`#jersey`, `#identity`, `#broadcast`, `#honours`, `#sponsors`) resolve to the matching Club view, so shared links still land somewhere sensible.
- `scripts/check-internal-links.mjs` and the SEO route list include the new routes.

### Styling

- Mobile components live under `src/mobile/`: shell, screens, a small set of row/list primitives, and the CSS.
- Mobile CSS lives in `src/mobile/mobile-app.css`.
- Class names are namespaced `m-`. The root is `.m-app`, not `.site`, so `.site`-scoped legacy rules do not apply.
- Unscoped legacy selectors that still reach mobile markup are neutralised inside `.m-app` rather than overridden one by one.
- Use Atlas tokens (`--a-*`) for colour, type and radius.
- Breakpoints: only the 900 px switch, plus one 380 px tweak for very narrow phones if needed.
- **Desktop CSS on phones (builder's call):** loading the desktop CSS only on the desktop tree is preferred for weight. If that is impractical, scoping is enough.

### Behaviour and quality bar

- **Touch targets:** at least 44 px.
- **Text:** body at least 15 px; labels at least 12 px.
- **Focus and screen readers:** visible focus everywhere. The tab bar uses `nav` with `aria-current="page"`.
- **No layout shift:** loading states keep the final height, and images have fixed aspect ratios.
- **Motion:** transitions are short (≤ 200 ms) and disabled under reduced motion.
- **Scroll:** each tab keeps its own scroll position when you switch away and back.
- **Updates:** live data updates in place without moving the row the user is reading.

## Calls made while reviewing (marked as Claude's calls)

- **Home league row:** Home shows the same competition the desktop "quick team status" strip shows today, taken from `COMPETITION_SEASONS` / the match-centre primary competition. It does not show every league.
- **No upcoming match:** Home reuses the hero's existing "no scheduled match" and loading states. The next-match block then shows the last result first.
- **Squad standout number:**
  - If the player leads the team in a stat, show the first of goals, assists, matches that they lead.
  - Otherwise show matches played.
  - Nex rows use the same rule with Nex stats.
- **News:** lives under Club, as a "Haberler" row shown only when published news exists.

## Left to the builder

- The exact icons: simple line icons in the Atlas style. No emoji.
- The sheet component for the competition picker.
- How tab scroll positions are stored.
- How the desktop CSS split is done.
- Component boundaries inside `src/mobile/`.
- How the standings row is focused when the list opens.

## Verification

- Screens at 320, 360, 390, 414, 768 and 820 px (TR and EN) show no sideways scroll, no clipped text and no mid-word breaks. Every tab and every legacy link is reachable.
- Desktop at 1024, 1280, 1920 and 2560 px is pixel-identical before and after, apart from the new routes.
- The existing `npm run verify`, `test:e2e`, `test:a11y` and `links:check` pass.
- New e2e tests cover:
  - the tab bar and the active state,
  - the competition picker,
  - legacy hash redirects on phones,
  - the layout switch when resizing across 900 px.
