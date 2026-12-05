# Mobile App Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On screens ≤ 900 px, replace today's stacked desktop layout with a simple app-like shell. It has a bottom tab bar (Home · Matches · Squad · Play · Club) and five purpose-built screens. The desktop site stays unchanged.

**Architecture:**
- `App.jsx` becomes a thin switch. A `matchMedia("(max-width: 900px)")` hook picks `MobileApp` (new, `src/mobile/`) or `DesktopApp` (today's `App.jsx` body, moved as-is).
- Both trees share routing (`useLocaleRoute`), data hooks (`useVpgData`, `useVpgCupData`, `useNexData`, `useMatchCenterData`, `useVpgRoster`, `useNexRoster`) and content modules. Only presentation is new.
- New screens use `m-`-namespaced classes under a `.m-app` root, which is not `.site`.
- Pages reused from desktop (penalty, builder, match/player detail, honours, partnerships, 404) render inside a `.site` wrapper under a back bar.

**Tech Stack:** React 19, Vite 8, plain CSS with Atlas tokens (`--a-*`), `node --test` for unit tests, the Vite `ssrLoadModule` + `renderToStaticMarkup` harness for component tests, and the CDP harness in `test/e2e/support` for e2e.

**Spec:** `docs/superpowers/specs/2026-12-05-mobile-app-shell-design.md`

## Global Constraints

- **Breakpoint:** the mobile layout applies at `(max-width: 900px)`. At most one extra tweak at `(max-width: 380px)`. No other media queries in mobile CSS.
- **Tabs, in order:** `home`, `matches`, `squad`, `play`, `club`.
  - TR labels: Ana sayfa, Maçlar, Kadro, Oyna, Kulüp.
  - EN labels: Home, Matches, Squad, Play, Club.
- **New routes:**
  - `club`: TR `kulup`, EN `club`.
  - `play`: TR `oyna`, EN `play`.
  - Every existing URL and hash keeps working on both layouts.
- **Club views (hashes):**
  - TR `#hikaye`, `#forma`, `#takip`.
  - EN `#story`, `#kit`, `#follow`.
- **Classes:** `m-` prefix. The root element is `<div class="m-app">`. Mobile CSS lives in one file: `src/mobile/mobile-app.css`.
- **No boxes:** no boxed tiles or card grids. Use borderless rows, `var(--a-rule)` hairlines and gradients.
- **Colours:** Atlas tokens only. ALTAIR is always `var(--a-star)`.
- **Size and motion:**
  - Touch targets ≥ 44 px.
  - Body text ≥ 15 px; labels ≥ 12 px.
  - Transitions ≤ 200 ms, none under `prefers-reduced-motion: reduce`.
- **Button styles:**
  - "Twitch'te izle" / "Watch on Twitch" is the only filled button on Home.
  - "Bize katıl" / "Join us" uses outline style and links to `SITE_LINKS.discord` in a new tab.
- **Out of scope:**
  - No change to Penalty Arena gameplay or art. No change to Builder logic.
  - No new APIs and no new analytics events.
  - No placeholder names or invented data. When data is missing, hide the row or show the existing empty/unavailable copy.
- **Desktop at > 900 px stays visually identical:** SSIM ≥ 0.995 against the pre-change build at 1024, 1280, 1920 and 2560.

## Review Focus

1. **Penalty Arena on a 390×844 phone.** The pitch and the shoot button must sit fully above the bottom tab bar. *Test:* Task 9 asserts that `.pen-primary` and `.pen-play-area` end above `.m-tabbar`.
2. **Rotating or resizing across 900 px on a deep link.** On `/tr/maclar#fixtures`, the user must stay on the same path and hash, see the matching view, and get no console errors. *Test:* Task 10.
3. **VPG feed down or still loading.** Home and Matches must show the calm loading/unavailable copy at a stable height, never a blank screen or a crash. *Test:* Task 4 and Task 5 component tests with `data:null`, `failed:true`.
4. **Long names at 320 px.** "European Pro Series HT" and long gamertags must not cause sideways scroll or mid-word breaks on any tab. *Test:* Task 10 runs the 320 px overflow check across all five tabs.
5. **Switching language on a Club view.** `/tr/kulup#forma` must go to `/en/club#kit` and back. A legacy `/en#jersey` link on a phone must land on `/en/club#kit`. *Test:* Task 1 unit tests.

---

## File Structure

**New, under `src/mobile/`:**

| File | Responsibility |
|---|---|
| `mobileRoutes.js` | Tab for a route, back target, club-view hashes, legacy-hash redirects (pure). |
| `useIsMobileLayout.js` | `MOBILE_LAYOUT_QUERY` and the media-query hook. |
| `mobileCopy.js` | All new TR/EN strings for the mobile screens. |
| `MobileApp.jsx` | The shell: top bar, screen switch, tab bar, scroll memory. |
| `shell/MobileTabBar.jsx` | The five tab links. |
| `shell/MobileTopBar.jsx` | Title, logo or back arrow. |
| `shell/MobileIcons.jsx` | Line icons for the five tabs, back and external links. |
| `shell/keyboard.js` | `isKeyboardOpen` (pure). |
| `LegacyPage.jsx` | Wraps reused desktop pages in `.site` under the back bar. |
| `home/homeModel.js` | Last result and standing selection (pure). |
| `home/MobileHome.jsx` | Home screen. |
| `matches/competitionModel.js` | Competition options and normalised data per competition and view (pure). |
| `matches/CompetitionSheet.jsx` | The competition picker sheet. |
| `matches/MobileMatches.jsx` | Matches screen. |
| `squad/MobileSquad.jsx` | Squad screen. |
| `play/leaderboardModel.js` | Picks the top 3 penalty entries (pure). |
| `play/MobilePlay.jsx` | Play screen. |
| `club/MobileClub.jsx` | Club root and the three club views. |
| `mobile-app.css` | All mobile styles. |

**New, elsewhere:**
- `src/app/DesktopApp.jsx`: today's `App.jsx` body, unchanged apart from the `club` and `play` routes.
- `src/features/hero/vpgHeroMatchCenter.js`: the `matchCenter`-shaped object `LiveHero` builds from VPG data, extracted so Home can use it.

**Modified:**
- `src/app/App.jsx`: becomes the switch.
- `src/app/routes.js`: two route definitions and club-hash localisation.
- `src/seo/seo.js`: metadata and catalog entries for `club` and `play`.
- `src/features/hero/LiveHero.jsx`: uses the extracted builder.
- `src/features/squad/leagueRosterModel.js`: `getPlayerProfileHref`, `getStandoutStat`.
- `src/features/squad/LeagueSquad.jsx`: uses `getPlayerProfileHref`.

**Tests:**
- Unit:
  - `test/mobileRoutes.test.js`
  - `test/mobileModels.test.js` (home, competition, leaderboard, keyboard)
  - `test/vpgHeroMatchCenter.test.js`
  - `test/leagueRosterModel.test.js` (extended)
  - `test/appStructure.test.js` (extended, if it lists routes)
- Component: `test/component/mobile-screens.test.js`.
- E2E: `test/e2e/mobile-shell.e2e.test.js`, plus updates to the phone-width tests in `test/e2e/site.e2e.test.js`.

---

### Task 0: Desktop baseline (before any change)

Purpose: capture the desktop build as it is now, so Task 10 can prove the desktop did not change.

- [ ] **Step 1: Build the current commit.**

  Run `npm run build`.
  Expected: `✓ built`.

- [ ] **Step 2: Capture baseline screenshots.**
  - Write a scratch script (outside the repo) that uses `launchBrowser` and `startTestServer` from `test/e2e/support`.
  - Capture full-page PNGs of `/tr`, `/tr/maclar`, `/tr/kadro`, `/tr/penalti`, `/tr/builder`, `/tr/basarilar`, `/tr/partnerlik` and `/tr/oyuncular/vpg-732864`.
  - Widths: 1024, 1280, 1920, 2560. Use `setReducedMotion(true)`.
  - Scroll the page through once before capturing, so deferred sections mount.
  - Save them to a scratch folder `desktop-baseline/`.

  Expected: 32 PNG files.

### Task 1: Routes for Club and Play, and mobile route model

**Files:**
- Modify: `src/app/routes.js` (`ROUTE_DEFINITIONS`, `getLocalizedRoutePath`)
- Modify: `src/seo/seo.js` (metadata near the `penalty` branch; catalog list at `buildPublicRouteCatalog`)
- Modify: `src/app/App.jsx` (desktop handling; this code moves to `DesktopApp.jsx` in Task 2)
- Create: `src/mobile/mobileRoutes.js`
- Test: `test/mobileRoutes.test.js`

**Interfaces:**
- Produces:
  - `MOBILE_TABS: readonly ["home","matches","squad","play","club"]`
  - `getMobileTab(routeName: string) -> MobileTab`
  - `getMobileBackHref(route) -> string | null`
  - `CLUB_VIEWS: { tr: { story:"#hikaye", kit:"#forma", follow:"#takip" }, en: { story:"#story", kit:"#kit", follow:"#follow" } }`
  - `getClubView(hash: string) -> "story" | "kit" | "follow" | null`
  - `getMobileLegacyRedirect(route, hash: string) -> string | null`

- [ ] **Step 1: Write the failing tests.**

  `test/mobileRoutes.test.js`:
  - **`club and play routes resolve in both locales`:**
    - `resolveRoute("/tr/kulup").name === "club"`
    - `resolveRoute("/en/club").name === "club"`
    - `resolveRoute("/tr/oyna").name === "play"`
    - `getRoutePath("play","en") === "/en/play"`
  - **`every route maps to one of the five tabs`:**
    - home → `"home"`
    - matches, match-detail → `"matches"`
    - squad, player-detail → `"squad"`
    - play, penalty, builder → `"play"`
    - club, honours, partnerships → `"club"`
    - not-found → `"home"`
  - **`back target is the tab root for detail pages and null for tab roots`:**
    - `getMobileBackHref(resolveRoute("/tr/maclar/match-vpg-1")) === "/tr/maclar"`
    - `getMobileBackHref(resolveRoute("/en/penalty")) === "/en/play"`
    - `getMobileBackHref(resolveRoute("/tr/basarilar")) === "/tr/kulup"`
    - `getMobileBackHref(resolveRoute("/tr/kadro")) === null`
    - `getMobileBackHref({ ...resolveRoute("/tr/kulup"), hash:"#forma" }) === "/tr/kulup"`
  - **`legacy home hashes land on the matching club view`:**
    - `getMobileLegacyRedirect(resolveRoute("/tr"), "#jersey") === "/tr/kulup#forma"`
    - `"#identity"` → `"/tr/kulup#hikaye"`
    - `"#broadcast"` → `"/tr/kulup#takip"`
    - `getMobileLegacyRedirect(resolveRoute("/en"), "#jersey") === "/en/club#kit"`
    - `getMobileLegacyRedirect(resolveRoute("/tr"), "#main-content") === null`
    - `#honours` and `#sponsors` are not handled here: `LEGACY_HASH_TARGETS` in `routes.js` already sends them to the honours and partnerships routes on both layouts. Only the three home-hash targets (`#jersey`, `#identity`, `#broadcast`) need a phone redirect.
    - `getMobileLegacyRedirect(resolveRoute("/tr/kadro"), "#jersey") === null`
  - **`language switch keeps the club view`:**
    - `getLocalizedRoutePath(resolveRoute("/tr/kulup"), "en", "#forma") === "/en/club#kit"`
    - `getLocalizedRoutePath(resolveRoute("/en/club"), "tr", "#story") === "/tr/kulup#hikaye"`
    - `getLocalizedRoutePath(resolveRoute("/en/club"), "tr", "") === "/tr/kulup"`
  - **`club and play are public, indexable routes`:** `buildPublicRouteCatalog()` contains canonical paths `/tr/kulup`, `/en/club`, `/tr/oyna` and `/en/play`.

- [ ] **Step 2: Run the tests and confirm they fail.**

  Run `node --test test/mobileRoutes.test.js`.
  Expected: FAIL. `club` resolves to `not-found` and the module is missing.

- [ ] **Step 3: Implement the routes and the model.**
  - Add `{ name:"club", paths:{ tr:["kulup"], en:["club"] }, sectionId:"identity" }` and `{ name:"play", paths:{ tr:["oyna"], en:["play"] }, sectionId:"penalty" }` to `ROUTE_DEFINITIONS`.
  - In `getLocalizedRoutePath`, translate club hashes through `CLUB_VIEWS`. Import the map from `src/mobile/mobileRoutes.js`, or define it in `routes.js` and re-export it from `mobileRoutes.js` to avoid a cycle.
  - In `seo.js`:
    - Add `club` and `play` metadata in the same style as the `penalty` line.
    - Club: TR "Kulüp | ALTAIR eSports", EN "Club | ALTAIR eSports".
    - Play: TR "Oyna | ALTAIR eSports", EN "Play | ALTAIR eSports".
    - Write one-sentence descriptions in the style of the existing ones.
    - Add both names to the catalog list.
  - Write `mobileRoutes.js` to satisfy the tests.

- [ ] **Step 4: Desktop behaviour for the new routes.**

  In `App.jsx` (moves in Task 2):
  - Treat `route.name === "club"` as the home page. `isHomepage` becomes true, and the scroll target comes from `route.sectionId` (`"identity"`).
  - Route `route.name === "play"` to `<PenaltyPage/>`.

- [ ] **Step 5: Run the checks and confirm they pass.**
  - Run `node --test test/mobileRoutes.test.js && npm run test:unit`. Expected: PASS.
  - Run `npm run build && npm run links:check`. Expected: "Internal link verification passed", with the new routes prerendered.

- [ ] **Step 6: Commit.**

  `git commit -m "Add club and play routes and the mobile route model"`

### Task 2: Layout switch and shell

**Files:**
- Create: `src/app/DesktopApp.jsx`, by moving the `AltairFC` body and its CSS imports out of `src/app/App.jsx` unchanged.
- Modify: `src/app/App.jsx`
- Create: `src/mobile/useIsMobileLayout.js`, `src/mobile/MobileApp.jsx`, `src/mobile/shell/MobileTabBar.jsx`, `src/mobile/shell/MobileTopBar.jsx`, `src/mobile/shell/MobileIcons.jsx`, `src/mobile/shell/keyboard.js`, `src/mobile/LegacyPage.jsx`, `src/mobile/mobileCopy.js`, `src/mobile/mobile-app.css`
- Test: `test/mobileModels.test.js` (keyboard), `test/component/mobile-screens.test.js` (shell)

**Interfaces:**
- Consumes: Task 1 `getMobileTab`, `getMobileBackHref`, `getMobileLegacyRedirect`.
- Produces:
  - `MOBILE_LAYOUT_QUERY = "(max-width: 900px)"`
  - `useIsMobileLayout() -> boolean`. It reads `matchMedia` synchronously in the `useState` initialiser and subscribes to `change`.
  - `isKeyboardOpen(viewportHeight: number, layoutHeight: number) -> boolean`. True when `layoutHeight - viewportHeight > 150`.
  - `getMobileCopy(locale: "tr" | "en") -> object` with keys `tabs.{home,matches,squad,play,club}`, `back`, and per-screen keys added by later tasks.
  - `<MobileTabBar active={MobileTab} locale copy/>`:
    - Renders `<nav class="m-tabbar" aria-label=…>` with five `<a>`.
    - The active link carries `aria-current="page"`.
    - Hrefs: `getRoutePath("home"|"matches"|"squad"|"play"|"club", locale)`.
  - `<MobileTopBar title backHref locale copy/>`:
    - With `backHref`, shows an `<a class="m-back" aria-label={copy.back}>`.
    - On Home (`title === null`), shows the ALTAIR mark linking to home.
  - `<LegacyPage>{children}</LegacyPage>`: renders `<div class="site m-legacy">{children}</div>`.
  - `<MobileApp/>`: owns `useLocaleRoute()` and `useMatchCenterData()`, exactly as `DesktopApp` does.

- [ ] **Step 1: Write the failing tests.**
  - **Unit, `test/mobileModels.test.js`:**
    - `isKeyboardOpen(500, 844) === true`
    - `isKeyboardOpen(800, 844) === false`
    - `isKeyboardOpen(844, 844) === false`
  - **Component, `test/component/mobile-screens.test.js`** (copy the Vite `ssrLoadModule` harness from `critical-ui.test.js`):
    - **`tab bar marks exactly one active tab and links to localized roots`:**
      - Render `MobileTabBar` with `active="squad"` and `locale="tr"`.
      - The markup contains five `href`s in tab order: `/tr`, `/tr/maclar`, `/tr/kadro`, `/tr/oyna`, `/tr/kulup`.
      - `aria-current="page"` appears exactly once, on `/tr/kadro`.
    - **`top bar shows back on detail pages and the mark on home`:**
      - With `backHref="/tr/maclar"`, the markup contains `class="m-back"` and `href="/tr/maclar"`.
      - With `title={null}` and no `backHref`, it has no `m-back` and contains `aria-label="ALTAIR eSports"`.

- [ ] **Step 2: Run the tests and confirm they fail.**

  Run `node --test test/mobileModels.test.js test/component/mobile-screens.test.js`.
  Expected: FAIL (modules missing).

- [ ] **Step 3: Implement the switch.**
  - `App.jsx` renders `isMobile ? <MobileApp/> : <DesktopApp/>`. Both are `lazy` imports with a `Suspense` fallback of `null`.
  - Keep every global CSS import where `DesktopApp` needs it. Reused desktop pages inside `LegacyPage` depend on it, so the CSS split is not done (allowed by the spec).
  - `MobileApp` imports `mobile-app.css` and `src/design/atlas.css` for the tokens.

- [ ] **Step 4: Implement the shell.**
  - **`MobileApp`:**
    - On mount and on `route.key` change, if `getMobileLegacyRedirect(route, route.hash)` returns a path, call `navigate(path, { replace:true })`.
    - Pick the screen by `route.name`:
      - `home` → `MobileHome` (Task 4)
      - `matches` → `MobileMatches` (Task 5)
      - `squad` → `MobileSquad` (Task 6)
      - `play` → `MobilePlay` (Task 7)
      - `club` → `MobileClub` (Task 8)
      - every other route → `LegacyPage` wrapping the same lazy page `DesktopApp` uses (Task 9)
    - Until Tasks 4–8 land, each tab root renders an empty `<main class="m-screen">` with its title.
  - **Scroll memory:** keep `Map<MobileTab, number>` in a ref. Save `scrollY` before the tab changes and restore it after render. Tapping the active tab calls `scrollTo({ top:0 })`.
  - **Keyboard:** on `visualViewport` `resize`, toggle `.m-app--keyboard`, which hides `.m-tabbar`.
  - **`mobile-app.css`:**
    - Base `.m-app`: background `var(--a-night)`, `font-family: var(--a-font)`, `color: var(--a-text)`.
    - Fixed `.m-tabbar`: height `calc(58px + env(safe-area-inset-bottom))`.
    - `.m-screen`: bottom padding equal to the tab bar height.
    - Row primitives: `.m-row`, `.m-kicker`, `.m-title`, `.m-link`, `.m-btn`, `.m-btn--outline`, `.m-seg`.
    - Each new class sets its own font, margin and colour, so element rules from legacy CSS cannot leak in.

- [ ] **Step 5: Run the tests and confirm they pass.**
  - Run `node --test test/mobileModels.test.js test/component/mobile-screens.test.js && npm run lint`. Expected: PASS.
  - Run `npm run build`. Expected: `✓ built`.

- [ ] **Step 6: Commit.**

  `git commit -m "Switch phones to a mobile shell with a bottom tab bar"`

### Task 3: Shared data helpers

**Files:**
- Create: `src/features/hero/vpgHeroMatchCenter.js`
- Modify: `src/features/hero/LiveHero.jsx` (replace the inline `useMemo` body with a call)
- Modify: `src/features/squad/leagueRosterModel.js`, `src/features/squad/LeagueSquad.jsx` (lines 64–67 use the new helper)
- Test: `test/vpgHeroMatchCenter.test.js`, `test/leagueRosterModel.test.js`

**Interfaces:**
- Produces:
  - `buildVpgHeroMatchCenter({ data, loading, failed, nowMs }) -> { meta:{status}, nextMatch, recentResults:[] }`, identical output to today's `LiveHero` memo.
  - `getPlayerProfileHref(player, league: "vpg" | "nex", locale) -> string`
    - vpg → `getRoutePath("player-detail", locale, "vpg-"+id)`
    - nex with `profileId` → that profile + `"#nex"`
    - nex without `profileId` → `player.sourceUrl`
  - `getStandoutStat(player, bests) -> { stat:"goals" | "assists" | "apps", value:number }`
    - Returns the first of goals, assists, apps where `player[stat] === bests[stat].lead`.
    - Otherwise returns `{ stat:"apps", value:player.apps ?? 0 }`.

- [ ] **Step 1: Write the failing tests.**
  - **`test/vpgHeroMatchCenter.test.js`:**
    - **`picks the earliest ALTAIR fixture not older than two hours`:** with two ALTAIR fixtures (3 h ago and 2 days ahead) and one non-ALTAIR fixture, `nextMatch.startsAt` is the 2-day one, `competition === "VPG Elite B"`, `timezone === "Europe/Istanbul"`, and the home or away side `id === "altair-esports"`.
    - **`reports loading, error and empty status without data`:**
      - `{ data:null, loading:true }` → `meta.status === "loading"`
      - `{ data:null, failed:true }` → `"error"`
      - `{ data:null }` → `"empty"`
  - **`test/leagueRosterModel.test.js`** (add):
    - **`standout stat prefers the stat the player leads`:**
      - With `bests = getStatBests(players)`, the top scorer gets `{ stat:"goals" }`.
      - The assist leader with fewer goals gets `{ stat:"assists" }`.
      - A player who leads nothing gets `{ stat:"apps", value:<their apps> }`.
    - **`profile href follows league rules`:**
      - `getPlayerProfileHref({ id:732864 }, "vpg", "tr") === "/tr/oyuncular/vpg-732864"`
      - `getPlayerProfileHref({ profileId:"732864" }, "nex", "en") === "/en/players/vpg-732864#nex"`
      - `getPlayerProfileHref({ sourceUrl:"https://x" }, "nex", "tr") === "https://x"`

- [ ] **Step 2: Run the tests and confirm they fail.**

  Run `node --test test/vpgHeroMatchCenter.test.js test/leagueRosterModel.test.js`.
  Expected: FAIL (missing exports).

- [ ] **Step 3: Implement.**
  - Move the memo body from `LiveHero.jsx` into `buildVpgHeroMatchCenter` with no behaviour change. `LiveHero` calls it inside its `useMemo`.
  - Add the two roster helpers. `LeagueSquad` uses `getPlayerProfileHref`.

- [ ] **Step 4: Run the tests and confirm they pass.**

  Run `npm run test:unit && npm run test:component`.
  Expected: PASS, including the existing Hero and squad tests.

- [ ] **Step 5: Commit.**

  `git commit -m "Extract hero match and roster helpers for reuse"`

### Task 4: Home screen

**Files:**
- Create: `src/mobile/home/homeModel.js`, `src/mobile/home/MobileHome.jsx`
- Modify: `src/mobile/mobileCopy.js` (home strings), `src/mobile/mobile-app.css`, `src/mobile/MobileApp.jsx`
- Test: `test/mobileModels.test.js`, `test/component/mobile-screens.test.js`

**Interfaces:**
- Consumes:
  - Task 3 `buildVpgHeroMatchCenter`.
  - `resolveHeroState({ matchCenter, nowMs })` and `getCountdownParts(remainingMs)` from `heroState.js`.
  - `useHeroCountdown(startsAt)`.
  - `useVpgData()`.
- Produces:
  - `selectLastResult(vpgData) -> { opponent:string, outcome:"W" | "D" | "L", score:{ own, other } } | null`. This is the same rule as `QuickTeamStatus`: latest scored ALTAIR match.
  - `selectStanding(vpgData) -> { position:number, points:number, teams:number } | null`
  - `MobileHomeView({ locale, copy, hero, lastResult, standing, status })`: presentational.
  - `MobileHome({ locale })`: container that wires the hooks.

**Home order and copy:**
1. ALTAIR mark (`/logo-3d-320.webp`).
2. Motto, TR "BİRLİKTE oynarız, BİRLİKTE kazanırız." / EN "We play TOGETHER, we win TOGETHER." Reuse the hero copy from `getMessages`.
3. One-line club description, from the same hero copy.
4. Two actions:
   - "Bize katıl" / "Join us": outline, Discord, new tab.
   - "Bizi tanı →" / "Meet the club →": links to the club route.
5. Next-match block: kicker "Sıradaki maç · VPG Elite B", teams with ALTAIR in `--a-star`, kick-off "Pazartesi 23:45 TSİ" via `formatMatchDate`/`formatMatchTime` with Turkey time, the days/hours/minutes countdown, and the filled "Twitch'te izle" (`SITE_LINKS.twitch`).
6. "Son maç" row.
7. League row "7 · ALTAIR eSports · 66 p" with "Tüm tablo →" linking to `getRoutePath("matches", locale) + "#standings"`.

**Fallbacks:**
- No match (`kind:"no-match"`): show the existing hero no-match copy and move the last-match row above it.
- Unavailable or loading: same layout, values replaced by the existing loading/unavailable copy. Block heights are fixed (`min-height` on `.m-next`), so nothing jumps.

- [ ] **Step 1: Write the failing tests.**
  - **Unit:**
    - **`last result picks the newest scored ALTAIR match`:** two scored ALTAIR results and one unscored → newest scored; `outcome` is `"W"` when the own score is higher.
    - **`standing finds ALTAIR and counts teams`:** `{ position:7, points:66, teams:26 }` for a 26-row fixture with ALTAIR seventh; `null` when ALTAIR is absent.
  - **Component, `MobileHomeView`:**
    - **`home shows intro, join and meet actions before the match`:**
      - The index of "Bize katıl" < index of "Bizi tanı" < index of "Sıradaki maç".
      - The Discord href is `https://discord.gg/UdpZVu8FK`, with `target="_blank"`.
      - Exactly one element has class `m-btn ` without `--outline`: the Twitch one.
    - **`home survives missing data`:** with `status:"loading"`, `hero:{ kind:"no-match" }`, `lastResult:null`, `standing:null`, the render does not throw, contains no "undefined" and no "NaN", and contains the loading copy.

- [ ] **Step 2: Run the tests and confirm they fail.**

  Run `node --test test/mobileModels.test.js test/component/mobile-screens.test.js`.
  Expected: FAIL.

- [ ] **Step 3: Implement** `homeModel.js`, `MobileHome.jsx`, the copy and the CSS. Wire Home into `MobileApp`.

- [ ] **Step 4: Run the tests and confirm they pass.**

  Same command as Step 2. Expected: PASS.

- [ ] **Step 5: Commit.**

  `git commit -m "Mobile Home: intro, join, next match, last result, league row"`

### Task 5: Matches screen

**Files:**
- Create: `src/mobile/matches/competitionModel.js`, `src/mobile/matches/CompetitionSheet.jsx`, `src/mobile/matches/MobileMatches.jsx`
- Modify: `mobileCopy.js`, `mobile-app.css`, `MobileApp.jsx`
- Test: `test/mobileModels.test.js`, `test/component/mobile-screens.test.js`

**Interfaces:**
- Consumes:
  - `useVpgData()`, `useVpgCupData()`, `useNexData()`, `useMatchCenterData()` (archive).
  - `getMatchCenterTabFromHash` from `matchCenterNavigation.js`, for `#standings`, `#fixtures` and `#results`.
  - `createMatchSlug`, `getRoutePath`.
- Produces:
  - `COMPETITIONS`, as `{ id, label, source }`:
    - `vpg-elite`: label "VPG · Elite B"
    - `vpg-cup`: label "VPG · European Pro Series HT"
    - `nex`: label "Nex Süper Lig"
    - `eml-archive`: label TR "EML FC26 Yaz Ligi (arşiv)", EN "EML FC26 Summer League (archive)"
  - `selectCompetitionView(id, view: "standings" | "fixtures" | "results", sources, locale) -> { status:"loading" | "ready" | "unavailable", rows:StandingRow[], matches:MatchRow[], updatedAt:string | null, sourceUrl:string }`
    - `StandingRow = { position, name, played, goalDifference, points, isAltair }`
    - `MatchRow = { id, href, external:boolean, startsAt, home, away, score|null, isAltairHome }`
    - Nex: matches are filtered to ALTAIR, and `href` is the source URL with `external:true`, as `NexCompetition` does today.
    - VPG: `href` is `"/tr/maclar/match-vpg-"+id`, localized.
    - EML archive: built from `matchCenter.standings`, `recentResults` and `upcomingFixtures`, with `href` from `createMatchSlug`.
  - `MobileMatchesView({ locale, copy, competition, view, data, onCompetition, onView })`

**Behaviour:**
- One picker button showing the current label and ▾. It opens `CompetitionSheet`, a `<dialog>` with four radio-style rows. The sheet closes on selection, on Esc and on backdrop tap, and returns focus to the button.
- Below the picker, a segmented control: Puan / Fikstür / Sonuçlar.
- The view syncs to the URL hash (`#standings`, `#fixtures`, `#results`) with `history.replaceState`. The default is `standings`.
- **Standings:** columns #, team, O, AV, P. The `isAltair` row is highlighted. A small secondary "Tüm sütunlar" / "All columns" toggle (`aria-pressed`) adds G, B, M, AG, YG; the table scrolls sideways inside its own wrapper, never the page. After first data render, `scrollIntoView({ block:"center" })` runs once when the row is outside the viewport.
- **Fixtures and results:** rows of date, teams and score. Tapping opens `href`.
- The footer line shows the updated time and the source link.

- [ ] **Step 1: Write the failing tests.**
  - **Unit:**
    - **`standings normalise and flag ALTAIR`:** `selectCompetitionView("vpg-elite","standings",{ vpg:{ data:fixtureWith26Rows } },"tr")` returns `status === "ready"`, 26 rows, and `rows[6].isAltair === true`.
    - **`nex matches are ALTAIR-only and external`:** every row has `external:true` and involves `"ALT"`.
    - **`missing data is loading, failed data is unavailable`:**
      - `{ vpg:{ data:null, loading:true } }` → `"loading"`
      - `{ vpg:{ data:null, failed:true } }` → `"unavailable"`
    - **`vpg match rows link to the localized detail route`:** `href === "/en/matches/match-vpg-1"` for locale `"en"`.
  - **Component:**
    - **`matches shows one picker and one segmented control`:** exactly one `class="m-picker"`, exactly one `class="m-seg"`, and the picker label "VPG · Elite B".
    - **`unavailable data shows the source link, not an empty table`:** with `status:"unavailable"`, the markup contains "VPG resmî kaynağı" and no `<table`.

- [ ] **Step 2: Run the tests and confirm they fail.**

  Run `node --test test/mobileModels.test.js test/component/mobile-screens.test.js`.
  Expected: FAIL.

- [ ] **Step 3: Implement** the model, the sheet and the screen. Wire Matches into `MobileApp`.

- [ ] **Step 4: Run the tests and confirm they pass.** Expected: PASS.

- [ ] **Step 5: Commit.**

  `git commit -m "Mobile Matches: one competition picker, one view switch"`

### Task 6: Squad screen

**Files:**
- Create: `src/mobile/squad/MobileSquad.jsx`
- Modify: `mobileCopy.js`, `mobile-app.css`, `MobileApp.jsx`
- Test: `test/component/mobile-screens.test.js`

**Interfaces:**
- Consumes:
  - `useVpgRoster()`, `useNexRoster()`.
  - `groupLeaguePlayers`, `getPositionName`, `getStatBests`.
  - Task 3 `getStandoutStat` and `getPlayerProfileHref`.
  - `getLeaguePlayerImage`, `smallPortraitSrc` from `leaguePlayerImages.js`.
- Produces: `MobileSquadView({ locale, copy, league:"vpg" | "nex", onLeague, feed })`.

**Behaviour:**
- Segmented control VPG / Nex Leagues.
- Groups in field order with a kicker label.
- Each row is a single `<a>` covering the whole row, linking to `getPlayerProfileHref`. External Nex links open in a new tab with the existing new-tab label.
- Row contents:
  - A 38×46 portrait, using `smallPortraitSrc(image.src)` with `width="38" height="46"`. Players without art get the initials monogram.
  - The name.
  - `getPositionName(position, locale)`.
  - On the right, the standout value with the label maç/gol/asist (EN apps/goals/assists).
- Loading: three skeleton rows at the final height. Error: existing copy plus a retry button calling `feed.refetch`.

- [ ] **Step 1: Write the failing test.**

  **`squad lists players by position with one standout number each`:**
  - Fixture: a GK, two CBs where one leads goals, and an ST who leads assists.
  - Group labels appear in order: Kaleciler, Defans, Hücum.
  - The goal leader's row ends with "gol". The assist leader's row ends with "asist". The GK shows "maç".
  - Every row `href` starts with `/tr/oyuncular/vpg-`.

- [ ] **Step 2: Run the test and confirm it fails.** Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the test and confirm it passes.** Expected: PASS.

- [ ] **Step 5: Commit.**

  `git commit -m "Mobile Squad: one list by position with each player's standout number"`

### Task 7: Play screen

**Files:**
- Create: `src/mobile/play/leaderboardModel.js`, `src/mobile/play/MobilePlay.jsx`
- Modify: `mobileCopy.js`, `mobile-app.css`, `MobileApp.jsx`
- Test: `test/mobileModels.test.js`, `test/component/mobile-screens.test.js`

**Interfaces:**
- Produces:
  - `topEntries(entries: unknown, count = 3) -> { playerId:string, score:number }[]`. It returns `[]` for a non-array input and drops entries without a string `playerId` or a finite `score`.
  - `MobilePlayView({ locale, copy, leaders })`.
  - `MobilePlay` fetches `GET /api/penalty?period=week` once with `AbortSignal.timeout(10000)` and reads `data.entries`.

**Behaviour:**
- Penalty Arena block with `/games/penalty/stadium-v1.webp` (fixed aspect ratio 16:9), the title, the tagline "On penaltı. Tek hedef: zirve." / "Ten penalties. One goal: the top.", and an "Oyna" / "Play" button linking to `getRoutePath("penalty")`.
- A Builder row linking to `getRoutePath("builder")`.
- "Bu hafta zirvede" / "Top this week" with up to 3 rows. It is rendered only when `leaders.length > 0`.

- [ ] **Step 1: Write the failing tests.**
  - **Unit — `leaderboard keeps valid top three only`:**
    - `topEntries([{ playerId:"A", score:900 }, { playerId:"", score:1 }, { playerId:"B", score:"x" }, { playerId:"C", score:500 }, { playerId:"D", score:400 }, { playerId:"E", score:300 }])` returns players `["A","C","D"]`.
    - `topEntries(null)` returns `[]`.
  - **Component — `play hides the leaderboard without entries and links both games`:**
    - With `leaders:[]`, the markup has no "Bu hafta zirvede".
    - The hrefs `/tr/penalti` and `/tr/builder` are present.

- [ ] **Step 2: Run the tests and confirm they fail.** Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the tests and confirm they pass.** Expected: PASS.

- [ ] **Step 5: Commit.**

  `git commit -m "Mobile Play: Penalty Arena and Builder in one tab"`

### Task 8: Club screen and club views

**Files:**
- Create: `src/mobile/club/MobileClub.jsx`
- Modify: `mobileCopy.js`, `mobile-app.css`, `MobileApp.jsx`
- Test: `test/component/mobile-screens.test.js`

**Interfaces:**
- Consumes:
  - Task 1 `getClubView`, `CLUB_VIEWS`.
  - `getVerifiedHonours()` from `src/content/honours/index.js`.
  - `SITE_LINKS`, `SOCIAL_CHANNELS`.
  - `ClubIdentity` and `JerseyShowcase` (lazy, inside `LegacyPage`) for the story and kit views.
  - `switchLocale` from `useLocaleRoute`, passed in as `onLanguageChange`.
- Produces: `MobileClubView({ locale, copy, view:null | "story" | "kit" | "follow", honours, onLanguageChange })`.

**Root order** (`view === null`):
1. **Story:** heading from the club identity copy, two sentences, "Hikâyemiz →" linking to `#hikaye` / `#story`.
2. **Honours:** the first three verified honours as rows of mark + competition, then "Tüm başarılar →" linking to `getRoutePath("honours")`.
3. **Kit:** `/jersey/altair-jersey-front-480.webp` at a fixed size, the colours line, then "Formayı gör →" linking to `#forma` / `#kit`.
4. **Brands:** one line, "Markalar için →" linking to `getRoutePath("partnerships")`.
5. **Follow** (`id` from the follow hash, so `#takip` scrolls here): the four channels as labelled external links.
6. **Language:** TR / EN buttons with `aria-pressed`, calling `onLanguageChange`.
7. **Legal:** privacy and terms links, then the copyright line.

**News:** no news route exists in `ROUTE_DEFINITIONS` today, so the spec's "Haberler" row is not built. It is shown only when published news exists, and none can exist yet.

**Views:**
- `story` renders `LegacyPage > ClubIdentity`.
- `kit` renders `LegacyPage > JerseyShowcase`.
- Both views show a top bar whose back link points to the club root.

- [ ] **Step 1: Write the failing tests.**
  - **`club root lists story, honours, kit, brands, follow, language, legal in order`:** the index order of the section headings is strictly increasing, and the markup contains `10×`, `/tr/basarilar`, `/tr/partnerlik`, `/privacy.html` and `https://discord.gg/UdpZVu8FK`.
  - **`club root never shows unverified honours`:** with `honours:[]`, it renders no honours rows and no "Tüm başarılar".

- [ ] **Step 2: Run the tests and confirm they fail.** Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the tests and confirm they pass.** Expected: PASS.

- [ ] **Step 5: Commit.**

  `git commit -m "Mobile Club: story, honours, kit, brands, follow, language in one tab"`

### Task 9: Reused pages inside the shell

**Files:**
- Modify: `src/mobile/MobileApp.jsx`, `src/mobile/mobile-app.css`
- Test: `test/e2e/mobile-shell.e2e.test.js` (created here; extended in Task 10)

**Interfaces:**
- Consumes: the lazy page components from `DesktopApp`: `PenaltyPage`, `BuilderEntry`, `MatchDetailPage`, `PlayerDetailPage`, `HonoursPage`, `PartnershipsPage`, `NotFoundPage`. Pass the same props `DesktopApp` passes.

**Behaviour:**
- Each reused page renders as `LegacyPage` under `MobileTopBar` with `backHref = getMobileBackHref(route)`. The tab is `getMobileTab(route.name)`.
- The desktop `Navigation` and `SiteFooter` are not rendered on phones.
- Match detail and player profile must read as one column at 390 px (spec). Check them in the browser; any fix is a rule scoped to `.m-app .m-legacy` in `mobile-app.css`, never an edit to the desktop CSS files.
- On `penalty`, `.m-screen` bottom padding must keep the whole pitch and the shoot button above the tab bar. Measure in the browser and adjust padding or the pitch's max-height inside `.m-app .m-legacy`. Do not change penalty game files.

- [ ] **Step 1: Write the failing e2e test.**

  **`penalty pitch and shoot button sit above the tab bar on a phone`:**
  - Set the viewport to `390×844` and open `/tr/penalti`.
  - Wait for `.pen-play-area`.
  - Read the bounding rects of `.pen-play-area`, the shoot button `.pen-primary` and `.m-tabbar`.
  - Assert `shoot.bottom <= tabbar.top` and `field.bottom <= tabbar.top`.

- [ ] **Step 2: Run the test and confirm it fails.**

  Run `npm run build && node --test --test-concurrency=1 test/e2e/mobile-shell.e2e.test.js`.
  Expected: FAIL. The reused pages are not wired yet, or the tab bar overlaps.

- [ ] **Step 3: Implement** the wiring and the spacing.

- [ ] **Step 4: Run the tests and confirm they pass.**

  Run the same command, plus `node --test --test-concurrency=1 test/e2e/penalty-aim.e2e.test.js test/e2e/penalty-panenka.e2e.test.js test/e2e/builder-sharing.e2e.test.js`.
  Expected: PASS. If a penalty or builder test relies on the old desktop nav at 390 px, update only its selector.

- [ ] **Step 5: Commit.**

  `git commit -m "Render detail, penalty and builder pages inside the mobile shell"`

### Task 10: End-to-end coverage, old phone tests and desktop proof

**Files:**
- Modify: `test/e2e/mobile-shell.e2e.test.js`
- Modify: `test/e2e/site.e2e.test.js`. Update the tests at lines 50, 109, 155 and 238; desktop tests stay as they are.

- [ ] **Step 1: Write the e2e tests in `mobile-shell.e2e.test.js`.**
  - **`tab bar marks the active tab on every root`:** for each of `/tr`, `/tr/maclar`, `/tr/kadro`, `/tr/oyna`, `/tr/kulup` at 390×844, exactly one `.m-tabbar a[aria-current="page"]` exists and its `href` equals the path.
  - **`competition picker switches to the cup and back with focus restored`:**
    - Open `/tr/maclar` and press `.m-picker`.
    - The dialog is open. Choose "European Pro Series HT".
    - The dialog is closed, the picker text includes "European Pro Series HT", and `document.activeElement` is `.m-picker`.
  - **`legacy home hash opens the club kit view on a phone`:** opening `/tr#jersey` ends at `location.pathname + location.hash === "/tr/kulup#forma"`.
  - **`resizing across 900 px keeps the route and hash`:**
    - Open `/tr/maclar#fixtures` at 1280 and resize to 390.
    - `.m-app` is present, `location.hash === "#fixtures"`, and the segmented control has Fikstür pressed.
    - Resize back to 1280: `.site` is present and the path is unchanged.
    - No console errors throughout.
  - **`no tab overflows at phone widths`:** for each of the five roots at 320, 360, 414 and 820 px, `document.documentElement.scrollWidth <= innerWidth`.

- [ ] **Step 2: Update the old phone-width tests in `site.e2e.test.js`.**
  - **Line 50 (mobile menu):** replace with "mobile tab bar is keyboard reachable". Tab from the skip link reaches the first `.m-tabbar a`, and Enter navigates.
  - **Lines 109 and 155:** keep the desktop half. Re-point the 390 px half at the mobile screens: the Nex rows are ALTAIR-only and external; the player profile survives a refresh.
  - **Line 238:** keep it, run at 320 px.

- [ ] **Step 3: Run all checks and confirm they pass.**
  - `npm run verify`
  - `npm run test:e2e`
  - `npm run test:a11y`
  - `npm run links:check`
  - `node --test --test-concurrency=1 test/e2e/mobile-shell.e2e.test.js`
  - The builder e2e tests, with `E2E_BASE_URL` pointing at a running dev server.

  Expected: all PASS (existing skips unchanged).

- [ ] **Step 4: Prove the desktop did not change.**
  - With the new build, capture the same 32 PNGs as Task 0 into `desktop-after/`.
  - For each pair, run `ffmpeg -i before.png -i after.png -lavfi ssim -f null -`.
  - Expected: `All:` ≥ 0.995 for every pair. Any lower pair must differ only in live countdown digits; confirm by viewing both images.

- [ ] **Step 5: Phone screenshots for the user.**
  - Capture all five tabs plus `/tr/kulup#forma` and `/tr/penalti` at 320, 360, 390, 414, 768 and 820 px wide, in TR, and the five EN roots at 390.
  - Look at each one: no mid-word breaks, no overlap with the tab bar, ALTAIR in star blue.

- [ ] **Step 6: Commit.**

  `git commit -m "Cover the mobile shell end to end and retire old phone-layout tests"`
