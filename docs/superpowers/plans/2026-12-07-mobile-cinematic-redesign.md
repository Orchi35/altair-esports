# Mobile Cinematic Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the visual layer of the phone shell (≤900 px) in the approved Cinematic direction, keeping its routes, data and behaviour.

**Architecture:**
- Shared pieces go in new files under `src/mobile/shared/`:
  - a portrait model (pure functions);
  - portrait figure and rail components;
  - a top-bar overlay context.
- Each tab screen (`src/mobile/<tab>/`) is rewritten on top of these pieces.
- All styling stays in `src/mobile/mobile-app.css`.
- The desktop is not touched.

**Tech Stack:**
- React 19 and Vite.
- Tests run on the node test runner:
  - unit tests in `test/*.test.js`;
  - component tests through Vite `ssrLoadModule` and `renderToStaticMarkup` in `test/component/mobile-screens.test.js`;
  - e2e tests through the CDP harness in `test/e2e/`.

**Spec:** `docs/superpowers/specs/2026-12-07-mobile-cinematic-redesign-design.md`. Mockup: `output/mobile-redesign/directions.html` (direction B).

## Global Constraints

**Scope**
- Changes are limited to `src/mobile/`, `src/mobile/mobile-app.css`, `test/`, and new files under `public/` if needed.
- The desktop above 900 px is pixel-identical.
- Shared helpers in `src/features/` are used, not changed.
- Atlas tokens only: `mobile-app.css` contains no `rgb(`, `hsl(` or `#hex` values (enforced by `test/mobileRoutes.test.js`).

**Type, buttons and portraits**
- Labels are sentence case at 12–13 px, weight 600, colour `--a-muted`.
- `mobile-app.css` has no `text-transform:uppercase`.
- Display text uses `font-stretch:var(--a-wide)`, weight 800, with tabular numerals for figures.
- ALTAIR's own values use `--a-star`.
- The primary pill is 48 px high with `border-radius:999px`, background `--a-ice-2` and text colour `--a-night`. It has a light top edge and a soft blue glow, and shows "↗" when it opens a new tab.
- A portrait image is `-360.webp` in rails and `-720.webp` in heroes, with `object-position` taken from `LEAGUE_PLAYER_IMAGES`. It has no border and no panel, and a radius ≤ `--a-r3`.
- The portrait fallback is `/builder/player-silhouette-192.webp` plus initials.

**Accessibility and layout**
- Touch targets are at least 44 px; labels are at least 12 px.
- Each screen has exactly one `<h1>`. Decorative images have `alt=""`. Focus is visible.
- Text over images keeps a 4.5:1 contrast ratio, guaranteed by the overlay gradients.
- There is no layout shift: images carry `width`/`height` or `aspect-ratio`, and loading states keep their height.
- There is no sideways page scroll from 320 to 900 px, and no mid-word breaks. ALTAIR is `translate="no"`.
- `prefers-reduced-motion: reduce` removes entrances and the press scaling.

**Behaviour and repository**
- Shell behaviour stays unchanged: tab memory, scroll restore, the back arrow, the keyboard, game mode, the competition sheet, and the club view hashes. The existing e2e tests for these stay green.
- Copy lives in `src/mobile/mobileCopy.js` in both TR and EN.
- Commits stage explicit paths only. Never commit `.claude/`, `.agents/`, `skills-lock.json`, `output/` or `.superpowers/`.
- No push or merge.

## Review Focus

1. **Long gamertags and team names** in heroes, rails and the next-match block wrap, without overflow, at 320 px. *(Task 5 e2e, Task 6 e2e)*
2. **A mapped portrait URL that 404s** shows the silhouette fallback, never a broken image. *(Task 3 component)*
3. **The roster arriving late or failing.** The Home hero image is still painted. The caption space is reserved, or the caption is omitted. The rail shows silhouette skeletons, or is left out on error. *(Task 5 component)*
4. **The Istanbul day boundary.** At 2026-12-06T22:30:00Z (01:30 in Istanbul on 7 Dec), the hero pick uses the date "2026-12-07", not UTC. *(Task 2 unit)*
5. **Coming back to a tab with a restored scroll offset below the hero.** The top bar is solid on arrival, not transparent over content. *(Task 4 e2e)*

---

### Task 1: Baseline commit of the uncommitted visual pass

The working tree holds the approved 2026-12-06 logo, type and skill pass, which is uncommitted. The redesign builds on these files.

**Files** (commit exactly these):
- `src/mobile/home/MobileHome.jsx`
- `src/mobile/mobile-app.css`
- `src/mobile/shell/MobileTopBar.jsx`
- `src/mobile/play/MobilePlay.jsx`
- `test/component/mobile-screens.test.js`
- `public/altair-crest-96.webp`
- `public/altair-crest-384.webp`
- `public/builder/player-silhouette-192.webp`
- `docs/superpowers/specs/2026-12-06-mobile-visual-strength-design.md`
- `docs/superpowers/specs/2026-12-07-mobile-cinematic-redesign-design.md`
- `docs/superpowers/plans/2026-12-07-mobile-cinematic-redesign.md`

- [ ] **Step 1:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 2:** Commit with the message "Phone shell uses the current crest, wide Archivo display type and the mobile UI skill pass; Cinematic redesign spec and plan".

### Task 2: Portrait model

**Files:**
- Create: `src/mobile/shared/portraitModel.js`
- Test: `test/mobilePortraitModel.test.js`

**Interfaces:**
- Consumes:
  - `LEAGUE_PLAYER_IMAGES` and `getLeaguePlayerImage(league, id, profileId)` from `src/features/squad/leaguePlayerImages.js`;
  - `groupLeaguePlayers` from `src/features/squad/leagueRosterModel.js`.
- Produces:
  - `istanbulDateKey(nowMs: number) -> "YYYY-MM-DD"`, computed with `Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Istanbul" })`.
  - `pickDailyHeroId(dateKey: string, ids: string[]) -> string | null`. It is deterministic: an FNV-1a hash of `dateKey`, modulo `ids.length`. It returns `null` for an empty list.
  - `dailyHeroImage(nowMs: number) -> { id, src, objectPosition } | null`. It picks from `Object.keys(LEAGUE_PLAYER_IMAGES.vpg)` in key order.
  - `mostAppearances(players) -> player | null`. This is the player with the highest finite `apps`. A tie goes to the first in array order. If no player has an `apps` value above 0, it returns `null`.
  - `portraitPlayers(players, league, locale) -> player[]`. This lists the players that have an image, in the order of `groupLeaguePlayers` (goalkeepers, defence, midfield, attack, other).
  - `initials(name) -> string`. This moves here from `MobileSquad.jsx`, with the same behaviour.

- [ ] **Step 1: Write failing tests** in `test/mobilePortraitModel.test.js`:
  - `istanbulDateKey(Date.parse("2026-12-06T22:30:00Z")) === "2026-12-07"`.
  - `istanbulDateKey(Date.parse("2026-12-06T20:59:00Z")) === "2026-12-06"`.
  - `pickDailyHeroId("2026-12-07", ["a","b","c"])` is the same on two calls and is one of the three.
  - Over the 31 days of December 2026, more than one id is picked.
  - `pickDailyHeroId("2026-12-07", []) === null`.
  - `dailyHeroImage(Date.parse("2026-12-07T10:00:00Z")).src` matches `/^\/players\/vpg\/\d+-720\.webp$/`.
  - `mostAppearances([{id:"1",apps:5},{id:"2",apps:9},{id:"3",apps:9}]).id === "2"`.
  - `mostAppearances([{id:"1"}]) === null`.
  - `portraitPlayers` keeps only players with mapped art and puts a GK before an ST, whatever the input order (use ids `"893787"` for the GK and `"868786"` for the ST).
- [ ] **Step 2:** Run `node --test test/mobilePortraitModel.test.js`. Expected: FAIL, because the module is not found.
- [ ] **Step 3:** Implement `src/mobile/shared/portraitModel.js`. Update `MobileSquad.jsx` to import `initials` from it.
- [ ] **Step 4:** Run the test. Expected: PASS. Then run `npm run verify`. Expected: exit 0.
- [ ] **Step 5:** Commit.

### Task 3: Shared language and portrait components

**Files:**
- Create: `src/mobile/shared/Portrait.jsx`
- Modify:
  - `src/mobile/mobile-app.css` (foundation section at the top);
  - every screen that uses `m-kicker`: Home, Matches, Squad, Play, the competition sheet;
  - `test/mobileRoutes.test.js`;
  - `test/component/mobile-screens.test.js`.

**Interfaces:**
- Consumes: Task 2 `initials`, plus `getLeaguePlayerImage`, `smallPortraitSrc`, `getStandoutStat`, `getPositionName` and `getPlayerProfileHref`.
- Produces:
  - `PortraitFigure({ player, league, locale, copy, bests, size })`:
    - `size` is `"rail"` (about 150 × 210), `"small-rail"` (about 132 × 176) or `"large"` (full content width, aspect 4:5).
    - It renders a link to the profile when `getPlayerProfileHref` gives one, otherwise a `<div>`.
    - It shows the image (`-360.webp`, lazy) or the silhouette fallback after `onError`. The name is `translate="no"`, followed by the position and the standout number with its unit.
    - Its classes are `m-pf`, `m-pf--<size>`, `m-pf-img` and `m-pf-fallback`.
  - `PortraitRail({ labelledBy, children })`: a `<ul class="m-rail">` with scroll-snap. Each child is wrapped in `<li class="m-rail-item">`.
  - `RailSkeleton({ size, count = 3 })`: `aria-hidden` silhouette figures at the same size.
  - CSS classes:
    - `.m-label` (sentence-case small label) replaces `.m-kicker` everywhere;
    - `.m-display` (wide 800);
    - `.m-figure` (big number);
    - `.m-btn` is the pill (see Global Constraints);
    - `.m-motto` with the top-lit gradient built from `color-mix` of `--a-text`, `--a-ice`, `--a-ice-2` and `--a-night`;
    - type-scale custom properties `--m-t-label`, `--m-t-body`, `--m-t-row`, `--m-t-section`, `--m-t-figure` and `--m-t-hero` on `.m-app`.

- [ ] **Step 1: Write failing tests.**
  - In `test/mobileRoutes.test.js`, add "mobile CSS sets no uppercase labels": assert `/text-transform:\s*uppercase/` does not match `mobile-app.css`.
  - In the component tests, add "no tab root uses the old uppercase kicker": render Home, Matches, Squad, Play and Club, and assert none contains `m-kicker`.
  - In the component tests, add "portrait figure falls back to the silhouette": render `PortraitFigure` for `{ id:"999", name:"Ad Soyad", position:"ST", apps:3 }` with league `"vpg"`. Assert:
    - the markup contains `player-silhouette-192.webp`;
    - it contains `>AS<`;
    - it does not contain `/players/vpg/999`.
  - Add "portrait figure links a VPG player and shows the 360 image": render `{ id:"868786", name:"Xwrdodo", position:"ST", goals:23, apps:30 }`. Assert:
    - the markup contains `href="/tr/oyuncu/vpg-868786"` (use whatever `getPlayerProfileHref` returns; read it in the test);
    - it contains `src="/players/vpg/868786-360.webp"`;
    - it contains `translate="no"`.
- [ ] **Step 2:** Run `npm run verify`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
  - Add the CSS foundation.
  - Create `Portrait.jsx`. The image error state is handled the way `MobileSquad.jsx`'s `Portrait` does it today.
  - Replace `m-kicker` with `m-label` in markup.
  - Convert the table header and other uppercase rules to sentence case. The table header labels in `mobileCopy.js` become sentence case: "Takım", "O", "AV", "P".
- [ ] **Step 4:** Run `npm run verify`. Expected: exit 0. Then run `node --test --test-concurrency=1 test/e2e/mobile-shell.e2e.test.js`. Expected: all pass.
- [ ] **Step 5:** Commit.

### Task 4: Transparent top bar over heroes

**Files:**
- Create: `src/mobile/shell/topBarOverlay.jsx`
- Modify:
  - `src/mobile/shell/MobileTopBar.jsx`
  - `src/mobile/MobileApp.jsx`
  - `src/mobile/mobile-app.css`
- Test:
  - `test/component/mobile-screens.test.js`
  - `test/e2e/mobile-shell.e2e.test.js`

**Interfaces:**
- Produces:
  - `TopBarOverlayProvider({ initial, children })`.
  - `useTopBarOverlay() -> { overlay:boolean }`, for the bar.
  - `useHeroOverlay(ref)`, for heroes:
    - On mount it marks the overlay as available.
    - An IntersectionObserver on `ref`, with `rootMargin` equal to minus the top-bar height, sets `overlay` to true while the hero's bottom edge is below the bar and false otherwise.
    - On unmount it sets `overlay` to false.
  - `MobileTopBar` gains the `overlay` prop. It adds `m-topbar--overlay`: transparent background, no border, no blur, with a top gradient from `--a-night` to transparent so the crest stays legible.
  - On tab roots that have a hero, the bar shows no title (Home: crest plus wordmark; Squad on VPG, Play and the Club root: crest only). Matches and Squad on Nex keep the solid bar with the title.
  - `MobileApp` passes `initial = route.name === "home" || route.name === "play" || (route.name === "club" && !viewHash)`.
  - Squad sets the overlay from its hero hook only. Its initial value is false, so a Nex visit never shows a transparent bar.
- In overlay mode the screens start at the very top: the hero sits under the bar. The class `m-screen--hero` sets `margin-top: calc(-1 * (var(--m-topbar-h) + env(safe-area-inset-top)))` and `padding-top:0`.

- [ ] **Step 1: Write failing tests.**
  - Component test: "top bar is transparent when asked and keeps the crest". `MobileTopBar` with `overlay` contains `m-topbar--overlay` and `altair-crest-96.webp`.
  - E2E test "top bar is clear over the home hero and solid after it", at 390 × 844:
    - At `/tr` with scroll 0, `.m-topbar` has class `m-topbar--overlay`.
    - After `scrollTo(0, 900)` and a 300 ms wait, it does not.
  - E2E test "a restored scroll below the hero arrives with a solid bar" (Review Focus 5):
    - At `/tr`, scroll to 900, then click the Maçlar tab, then the Ana sayfa tab.
    - Wait for the scroll restore.
    - Assert `scrollY > 600` and no `m-topbar--overlay`.
  - E2E test: "Matches never shows a transparent bar".
- [ ] **Step 2:** Run the e2e file. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. The hero components land in Tasks 5–9. For this task, attach `useHeroOverlay` to the existing first section of Home (`.m-home-intro`), Play (`.m-pl-hero`) and Club (the first block), so the bar behaviour can be tested now.
- [ ] **Step 4:** Run `npm run verify` and the mobile-shell e2e. Expected: all pass.
- [ ] **Step 5:** Commit.

### Task 5: Home

**Files:**
- Modify:
  - `src/mobile/home/MobileHome.jsx` (rewrite of the view)
  - `src/mobile/home/homeModel.js`
  - `src/mobile/mobileCopy.js`
  - `src/mobile/mobile-app.css` (Home section)
- Test:
  - `test/mobileHomeModel.test.js` (create)
  - `test/component/mobile-screens.test.js`
  - `test/e2e/mobile-shell.e2e.test.js`

**Interfaces:**
- Consumes:
  - from Task 2, `dailyHeroImage` and `portraitPlayers`;
  - from Task 3, `PortraitFigure`, `PortraitRail` and `RailSkeleton`;
  - from Task 4, `useHeroOverlay`;
  - `useVpgRoster` and `getStatBests`.
- Produces:
  - `selectForm(vpgData) -> Array<"W"|"D"|"L">`: the ALTAIR results with a score, newest five, returned oldest first. It uses the same outcome rule as `selectLastResult`.
  - `MobileHomeView` gains these props:
    - `heroImage` (`{ id, src, objectPosition } | null`);
    - `heroPlayer` (`player | null`);
    - `form` (an array);
    - `roster` (`{ players, loading, error }`).
- **Copy, TR / EN:**

  | Key | TR | EN |
  |---|---|---|
  | `home.formTitle` | "Form · son 5" | "Form · last 5" |
  | `home.formOrder` | "eskiden yeniye" | "oldest to newest" |
  | `home.squadTitle` | "Kadro" | "Squad" |
  | `home.squadAll` | "Tümü" | "All" |

  The form letters use `quickStatus.formLabels` and the desktop mapping (W/D/L becomes G/B/M in TR).
- **Structure:**
  - **Hero** (`section.m-hero.m-home-hero`):
    - The `<img>` is the 720 portrait, with `fetchpriority="high"`, `decoding="async"`, `width="720"`, `height="900"` and `alt=""`.
    - A reserved caption slot (`.m-hero-caption`, fixed min-height) links to the hero player's profile when the player is in the roster.
    - The `h1.m-motto` keeps the existing motto copy.
    - The lede is the first sentence of `home.intro`.
    - Then the pill "Bize katıl ↗" and the link "Bizi tanı →".
    - Height is `min(68svh, 560px)`, at least 460 px. The overlay gradient goes from transparent to `--a-night`.
  - **Next match:**
    - It keeps all current states, copy and the fixed minimum height.
    - The layout is: label, teams in display type, a row with the kick-off (big time, with the day and zone under it), a hairline, the countdown, then the full-width pill.
  - **Status:**
    - Two columns on a hairline: "Son maç" with the big score and the opponent plus outcome, and "Lig sırası · Elite B" with the big "8." in `--a-star` and "66 puan · 26 takım".
    - Then the form row: five letters, `aria-hidden`, with a visually hidden sentence in words, oldest to newest.
    - The row is omitted when `form.length === 0`.
    - "Tüm tablo →" stays, with its `rememberCompetition` behaviour.
  - **Squad rail:**
    - `PortraitRail` of `portraitPlayers(roster.players, "vpg", locale)` at size `"rail"`.
    - While the roster is loading, it shows `RailSkeleton`.
    - On a roster error, the rail is omitted and the "Tümü →" link (`/tr/kadro`) stays.
  - **Freshness line:** unchanged.

- [ ] **Step 1: Write failing tests.**
  - Unit test: `selectForm` on six ALTAIR results (W, L, D, W, W, L by date, oldest first) returns the last five in oldest-first order.
  - Unit test: it ignores non-ALTAIR results and results with no score, and returns `[]` for `null` data.
  - Component tests: update the existing Home tests, keeping their behaviour assertions (one filled button, order, states, freshness line). Add these tests:
    - "home hero paints the daily portrait before data": `heroImage` is given, `roster:{ loading:true }`. Assert:
      - the markup contains `src="/players/vpg/868786-720.webp"` and `fetchpriority="high"`;
      - `.m-hero-caption` is present and empty;
      - `RailSkeleton` is present (`m-rail` with `aria-hidden="true"`).
    - "home hero names the player once the roster has them": assert the name and the profile href are in the caption.
    - "home leaves out the caption for a player not in the roster": the caption slot is empty.
    - "home form reads in words": form `["L","L","D","L","W"]`. Assert the visible letters `M M B M G` in order, and the hidden sentence containing "eskiden yeniye".
    - "home drops the form row without results" and "home drops the rail when the roster fails, keeping the squad link".
  - E2E tests at 390 × 844 on `/tr`:
    - The `#m-next-title` top is less than `innerHeight - tabbarHeight`.
    - With the longest roster name injected (e.g. "SV Fühlingen-Chorweiler eSports"), `document.documentElement.scrollWidth <= innerWidth` at 320 (Review Focus 1).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. `MobileHome` computes `dailyHeroImage(Date.now())` once per mount (`useMemo`) and reads `useVpgRoster()`.
- [ ] **Step 4:** Run `npm run verify`, the mobile-shell e2e and `npm run test:a11y`. Expected: all pass.
- [ ] **Step 5:** Capture `/tr` at 320, 390 and 820 into `output/mobile-redesign/` with the scratchpad `phone-flat.mjs`. Compare the 390 capture with mockup B; it should match its structure. Then commit.

### Task 6: Squad

**Files:**
- Modify:
  - `src/mobile/squad/MobileSquad.jsx`
  - `src/mobile/mobileCopy.js`
  - `src/mobile/mobile-app.css`
- Test:
  - `test/component/mobile-screens.test.js`
  - `test/e2e/mobile-shell.e2e.test.js`

**Interfaces:**
- Consumes:
  - from Task 2, `mostAppearances`;
  - from Task 3, `PortraitFigure`, `PortraitRail` and `RailSkeleton`;
  - from Task 4, `useHeroOverlay`.
- **Copy:**

  | Key | TR | EN |
  |---|---|---|
  | `squad.mostApps` | "En çok maç" | "Most appearances" |
  | `squad.count(n)` | "`${n} oyuncu`" | "`${n} players`" |

- **Structure:**
  - The `h1` is "Kadro", visible and small at the top left of the hero (`.m-hero-title`). On Nex it sits in a crest-light band.
  - **VPG hero:**
    - It is shown when `mostAppearances(players)` has art.
    - The image is 720, with "En çok maç · VPG" as the label.
    - The name is an `h2` in hero type, with two figures: apps and position.
    - It uses `useHeroOverlay`.
  - **Segment:** VPG / Nex Leagues, unchanged in behaviour, styled as the underlined segment.
  - **Groups:**
    - Each group has an `h2.m-label` with the label and count.
    - A group with three or more players shows as a `PortraitRail` at size `"small-rail"`.
    - A group with one or two players shows as `PortraitFigure` at size `"large"`.
  - **States:**
    - Loading shows rails of `RailSkeleton`. The busy area keeps its current minimum height.
    - Error, stale, empty and retry keep their current copy and behaviour.
    - Players without a profile stay non-links.

- [ ] **Step 1: Write failing tests.**
  - Update the existing four squad tests; their behaviour stays.
  - Add "squad VPG hero shows the most capped player with art": the player has `h2` text and the 720 src.
  - Add "a group of one or two shows large figures, three or more a rail".
  - Add "Nex has no image hero and keeps one h1".
  - Add the e2e test "squad has no sideways scroll at 320 with rails" (rails scroll inside themselves).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run verify`, the mobile-shell e2e and `npm run test:a11y`. Expected: all pass.
- [ ] **Step 5:** Capture `/tr/kadro` at 390 and compare it with mockup B. Commit.

### Task 7: Matches

**Files:**
- Modify:
  - `src/mobile/matches/MobileMatches.jsx`
  - `src/mobile/mobile-app.css`
- Test: `test/component/mobile-screens.test.js`

**Interfaces:**
- **Header:** `.m-mx-head` wraps the picker in a band of crest light (a radial gradient of `--a-star` over `--a-night`). The picker text is section/hero display type.
- **View switch:** the `.m-seg` on Matches gets `m-seg--pills`:
  - one track, `border-radius:999px`;
  - the current option is filled `--a-panel-3`;
  - every option is at least 44 px high.
- **Fixtures and results rows:** the score uses `.m-figure` at row size (about 22 px). Outcome colour applies to the W/D/L letter only.
- The table, the competition sheet and the data flow are unchanged.

- [ ] **Step 1: Write the failing test.** Extend "matches shows one picker and one segmented control" to assert `m-seg--pills` and `m-mx-head`.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run verify` and the mobile-shell e2e, which has competition-sheet tests. Expected: all pass.
- [ ] **Step 5:** Commit.

### Task 8: Play

**Files:**
- Modify:
  - `src/mobile/play/MobilePlay.jsx`
  - `src/mobile/mobileCopy.js`
  - `src/mobile/mobile-app.css`
- Test:
  - `test/component/mobile-screens.test.js`
  - `test/e2e/mobile-shell.e2e.test.js`

**Interfaces:**
- **Copy:** `play.builderLink` is TR "Oluştur", EN "Create".
- **Hero:**
  - The stadium image is full-bleed under the transparent bar, at a height of about `min(62svh, 520px)`, with the overlay gradient.
  - The `h2` is "Penalty Arena." in hero type, followed by the tagline and the "Oyna" pill.
  - It uses `useHeroOverlay`.
- **Builder section** (`section.m-pl-builder`, no longer a row):
  - The silhouette is about 120 px, on a radial `--a-star` light.
  - Beside it are an `h2` "FC27 Builder" in section type, the approved line, and a link "Oluştur →" to the builder route.
- **Leaderboard:** data and hiding are unchanged. The rank is muted, the name is the row title, and the score is a `.m-figure` at row size.

- [ ] **Step 1: Write failing tests.**
  - Update "play hides the leaderboard…" and "play lists the weekly leaders…".
  - Add "play builder is a section with its own heading and create link". Assert `<h2` containing "FC27 Builder" and an `href` to the builder route with the text "Oluştur".
  - E2E test at 390 × 844: the top of `.m-pl-cta` is greater than `innerHeight / 2` and its bottom is less than `innerHeight - tabbarHeight`.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run verify` and the mobile-shell e2e. Expected: all pass.
- [ ] **Step 5:** Commit.

### Task 9: Club

**Files:**
- Modify:
  - `src/mobile/club/MobileClub.jsx`
  - `src/mobile/mobileCopy.js`
  - `src/mobile/mobile-app.css`
- Test: `test/component/mobile-screens.test.js`

**Interfaces:**
- **Copy:** `club.finalMark` is TR "Final", EN "Final".
- **Hero** (`section.m-hero.m-cl-hero`):
  - The crest is `altair-crest-384.webp`, at the right, with ray light behind it, as in mockup C's `.c-top::before`, built from tokens.
  - The `h2` is the story title in hero type, followed by the story text and "Hikâyemiz →".
  - It uses `useHeroOverlay`.
  - The visually hidden `h1` "Kulüp" stays.
- **Honours:**
  - The mark is a `.m-figure`.
  - A mark with no digit (`!/\d/.test(honour.mark)`) shows `club.finalMark` instead.
  - The result text stays under the competition.
- **Kit:**
  - A full-width figure using `<img srcset="/jersey/altair-jersey-front-480.webp 480w, /jersey/altair-jersey-front-800.webp 800w" sizes="100vw">`.
  - The aspect ratio is 1122 / 1402, with `alt` set to `club.kitAlt`.
  - "Armayı taşı" copy and the link sit under the image.
- Partners, Follow, Language and Legal keep their structure and behaviour, restyled to the scale.
- The story and kit views are unchanged.

- [ ] **Step 1: Write failing tests.**
  - Keep all eight club tests, adjusting only the markup patterns that change.
  - Add "club shows a word, not a lone letter, for a final": the markup contains `>Final<` in the honours list and not `>F<`.
  - Add "club kit figure offers 480 and 800 sources".
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run verify`, the mobile-shell e2e and `npm run test:a11y`. Expected: all pass.
- [ ] **Step 5:** Commit.

### Task 10: Motion and tablet layout

**Files:**
- Modify: `src/mobile/mobile-app.css`
- Test:
  - `test/mobileRoutes.test.js`
  - `test/e2e/mobile-shell.e2e.test.js`

**Interfaces:**
- **Home entrance** (CSS only, on first paint):
  - The hero image fades in from opacity 0 over 450 ms.
  - The motto, then the lede, then the actions rise 12 px and fade in, staggered by 60 ms each, all within 450 ms.
  - `animation-fill-mode:both`.
  - Nothing else animates on its own.
- **Press feedback:** `.m-pf` scales to 0.98 on `:active`, like `.m-btn`.
- **Reduced motion:** under `@media (prefers-reduced-motion: reduce)`, no `animation` and no transform on active.
- **Tablet** (`@media (min-width:768px)`, inside the ≤900 shell):
  - The `.m-home-hero` and Squad hero become a two-column grid: copy on the left, portrait on the right, at 55 % width. The hero height is capped at 520 px.
  - Rails show more items, at the same figure sizes.

- [ ] **Step 1: Write failing tests.**
  - Unit test "mobile CSS turns every animation off for reduced motion": every selector with `animation:` outside the reduced-motion block has an `animation:none` counterpart inside it. Parse it with a simple regex over the block.
  - E2E test "no sideways scroll at 320, 360, 390, 414, 768, 820 and 900 on all five tab roots". This extends the existing overflow test with 900 and the Squad and Club roots.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run verify`, the mobile-shell e2e, `npm run test:a11y` and `npm run test:e2e`. Expected: all pass.
- [ ] **Step 5:** Capture all five tab roots at 390 and 820 into `output/mobile-redesign/`. Commit.

### Task 11: Final verification

- [ ] **Step 1:** Run the full suites: `npm run verify`, `node --test --test-concurrency=1 test/e2e/mobile-shell.e2e.test.js`, `npm run test:a11y` and `npm run test:e2e`.
  - Expected: all exit 0.
  - For the mobile-shell e2e, run it three times in a row to check for flakiness.
- [ ] **Step 2: Check the desktop is unchanged.**
  - Capture `/tr` at 1440 before (from the Task 1 commit, via `git stash`-free `git worktree add` of that commit, or from the saved `desk-1440.jpg`) and after.
  - The top 900 px must match visually.
- [ ] **Step 3: Run a Lighthouse mobile pass on `/tr`** (chrome-devtools).
  - LCP is the hero image.
  - CLS is under 0.05.
  - Note the scores in the handoff.
