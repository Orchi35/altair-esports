# Mobile redesign: Cinematic

Date: 2026-12-07 · Status: draft for approval · Replaces the visual layer of `2026-12-05-mobile-app-shell-design.md` (the shell's routes, tabs, data and behaviour stay) and supersedes `2026-12-06-mobile-visual-strength-design.md`.

Mockup: `output/mobile-redesign/directions.html` (direction B, Home and Squad).

## Intent

The phone shell works, but the user finds it amateurish and plain. Three things cause this:

- **Every screen has the same weight.** Each one is a flat navy page with a small label and then lines of text on hairlines, with no depth and no rhythm.
- **The club's strongest material is wasted.** The studio portraits are in the ALTAIR kit (`/players/vpg/*-720.webp`), but they appear only as 38 px thumbnails.
- **The language differs from the desktop.** The desktop uses sentence-case labels, a lit gradient motto, and "3–0" and "8." as big figures. The phone uses tracked uppercase kickers and plain white text.

The user asked for the mobile side to be redone from the ground up, as a senior designer would, and to stay in step with the current website. They chose the **Cinematic** direction: people and brand first, with the data right underneath in the desktop's big-figure style. Success means two things:

- A visitor's first second on the phone says "professional club".
- The phone looks like the same club as the desktop.

## Goals

- The squad portraits carry the identity. A full-bleed portrait opens Home and Squad.
- The desktop's Atlas language on the phone:
  - lit gradient motto;
  - wide Archivo display type;
  - "3–0" and "8." big figures;
  - G/B/M form letters;
  - star-blue pill buttons;
  - sentence-case small labels instead of tracked uppercase kickers.
- Every tab gets one strong opening moment, and everything after it stays quiet and scannable.
- The phone feels like an app:
  - a top bar that sits transparent over the hero and turns solid on scroll;
  - press feedback;
  - one orchestrated entrance on Home.

## Non-goals

- No new data sources, routes, tabs or features. The shell's information architecture and data hooks stay as they are.
- No change to the desktop (above 900 px).
- No change inside the reused desktop pages (Penalty Arena game, Builder, legal pages, player and match detail). Only the shell around them changes.
- No new photography. Only existing assets are used.

## Anti-goals

These would make it a failure even if it technically works:

- **Boxed tiles or card grids.** Portraits are photographic figures with a soft corner and no border or panel. Data sits on hairlines, not in boxes.
- **Decoration without a job.** Every element must say something; glows sit only behind the one element that matters on a screen.
- **Made-up facts.** There is no "player of the week" or any claim the data does not support.
- **A hero that hides the match.** On Home, the next match must start within the first screen at 390 × 844. Its heading and team names should show above the fold.
- **Slowness.** The hero image is the largest paint and must stay light; the 1 MB PNG sources are never served.

## Approaches considered

| | Direction | Trade-off |
|---|---|---|
| A | Matchday: Home opens as a scoreboard (both teams, kick-off time, countdown), then a swipe strip and short tables | Useful and fast, but the club's identity comes second; it looks like any live-score app |
| **B** | **Cinematic: full-bleed portrait and motto first, then match and stats in the desktop's big figures, squad as portrait rails** | **Strongest first impression, and uses the best assets; needs care so the hero does not push the match too low** |
| C | Atlas port: the desktop home shrunk to the phone | Most literal match with the desktop, but changes the "plain" feeling least |

**Picked: B**, by the user, on 2026-12-07. One borrowing from A is allowed if it helps: the scoreboard arrangement for the next match on Matches.

## Design

### Shared language (all tabs)

- **Labels:** small labels are sentence case, 12–13 px, weight 600, `--a-muted`, as on the desktop ("Sıradaki maç · VPG Elite B"). The tracked uppercase `.m-kicker` style goes away.
- **Display type:** wide Archivo (`font-stretch: var(--a-wide)`), weight 800, negative tracking.
  - Figures use tabular numerals.
  - ALTAIR's own values are in `--a-star`.
- **Motto:** the desktop's top-lit gradient. Words go from white to pale blue; "BİRLİKTE" goes from ice to `--a-ice-2`.
  - `mobile-app.css` must not contain literal colours; a unit test checks this.
  - The gradient stops are therefore built from tokens with `color-mix`, or added as Atlas tokens in `atlas.css` (adding variables does not change the desktop). The builder picks one.
- **Type scale:** six steps, used everywhere:
  - label (12–13 px);
  - body (15–16 px);
  - row title (16–17 px wide);
  - section title (21–22 px wide);
  - figure (34–44 px wide);
  - hero (34–40 px wide, the motto and the hero name).
- **Spacing:** a 4/8 px grid with a 20 px side margin.
- **Buttons:**
  - Primary is the desktop's primary colours as a pill: `--a-ice-2` fill and `--a-night` text (white on blue fails AA), 48 px high, a light top edge and a soft blue glow, with "↗" when it opens a new tab.
  - Secondary is a text link with "→".
  - One primary per screen section.
- **Portrait figure:**
  - The image is a `-360.webp` or `-720.webp` portrait, `object-position: 50% 0%`.
  - The corner radius is `--a-r3` or less.
  - A bottom gradient into the night carries the name, the position and one big number.
  - There is no border or panel.
  - **Fallback:** a player without art, or whose image fails, gets Builder's blue-rimmed silhouette (`/builder/player-silhouette-192.webp`) on the night, with the initials. This covers every Nex player today.
- **Top bar:**
  - On a screen that opens with a full-bleed hero (Home, Squad, Play, Club), the bar is transparent over the image. It has a soft dark gradient at the top so the status bar and crest stay legible.
  - Once the hero has scrolled under it, it turns into the current blurred night bar. An IntersectionObserver drives this, not a scroll listener per frame.
  - Detail pages keep the solid bar with the back arrow.
  - A tab root with no image hero (Matches, and Squad on Nex Leagues) keeps the solid bar.
  - The tab-root title moves into the hero. The bar shows only the crest, plus the wordmark on Home.
- **Tab bar:** stays at the bottom, blurred night, with the lit bar above the current tab (already built).
- **Motion:**
  - One entrance on Home: the portrait fades in, and the motto and actions rise 12 px and fade in, staggered within 450 ms.
  - Press feedback on buttons, rails and rows.
  - Rails scroll-snap.
  - Nothing animates on its own after load.
  - `prefers-reduced-motion` removes the entrance and the scaling.

### Home

1. **Hero:**
   - Full-bleed, from the top edge under the transparent bar. Its height is `min(68svh, 560px)`, at least 460 px.
   - The image is the portrait of one VPG player.
   - **Choosing the player:** the player rotates once a day, chosen deterministically from the Istanbul calendar date, through the players in `LEAGUE_PLAYER_IMAGES.vpg`. The image is known before any data arrives, so it can be preloaded and painted first.
   - **Caption:** once the VPG roster has loaded, a small caption at the top right names the player, their position and their standout stat (the same `getStandoutStat` rule as Squad). The caption links to the player profile.
     - If the player is not in the roster, no caption is shown.
     - The caption's space is reserved, so nothing moves.
   - **Overlay copy:** pinned to the bottom of the hero, over a gradient into the night:
     - the motto (gradient, two lines of two);
     - one short intro sentence;
     - "Bize katıl ↗" as the pill (Discord, new tab);
     - "Bizi tanı →" as the link (Club).
   - The crest is not repeated large here: the top bar carries the crest and wordmark, and the kit crest is on the player.
2. **Next match:**
   - The label "Sıradaki maç · VPG Elite B".
   - The teams in wide display, with ALTAIR in star blue.
   - One row with the kick-off ("23:45" big, with "Pazartesi · TSİ" under it), a hairline, then the countdown (days, hours, minutes).
   - "Twitch'te izle ↗" as a full-width pill.
   - **States:** loading, unavailable, season ended, no match, and live or broadcast. They keep the current copy and logic, and the block keeps a fixed minimum height in every state.
   - **No match scheduled:** the last result moves above this block, as now.
3. **Status:**
   - Two columns on one hairline:
     - "Son maç": "3–0" as the big figure, with the opponent and the coloured outcome under it;
     - "Lig sırası · Elite B": "8." big in star blue, with "66 puan · 26 takım".
   - Below that, one row: "Form · son 5" with the five G/B/M letters, oldest on the left. The letters follow the same rule and colours as the desktop's `QuickTeamStatus`, computed from the same VPG results.
     - The letters carry an accessible label in words, oldest to newest, as on the desktop.
     - With fewer than five results the row shows what exists; with none it is left out.
     - *(builder-check call)*
   - The "Tüm tablo →" link stays.
4. **Squad rail:**
   - The title "Kadro" with "Tümü →".
   - A horizontal scroll-snap rail of portrait figures, about 150 × 210, for the VPG players with portraits, each linking to their profile.
   - The figures follow the roster order: goalkeepers, defence, midfield, attack.
   - While the roster loads, the rail shows empty silhouette figures at the same size.
   - If the roster fails, the rail is left out and the "Tümü →" link stays.
   - *(builder-check call)*
   - The rail bleeds to the right edge, so it is clear it scrolls.
5. The freshness line, unchanged.

### Squad

- **Heading:** the screen's `<h1>` stays "Kadro", shown small at the top left of the hero; the hero player's name is an `<h2>`. *(builder-check call)*
- **Hero:**
  - For VPG, the player with the most appearances is shown full-bleed, about 430 px high, with "En çok maç · VPG", the name in hero type, and two figures (appearances and position).
  - A tie goes to the first player in roster order.
  - Nex has no portraits, so it gets no image hero: the title "Kadro" sits in a band of crest light.
- **VPG / Nex Leagues switch:** under the hero, as the desktop's underlined segment, in sentence case.
- **Position groups:**
  - Each group has a sentence-case heading with its player count, then a scroll-snap rail of portrait figures (about 132 × 176). Each figure shows the name, the position and one standout number.
  - **Exception:** a group with one or two players shows as large single figures, not a rail.
  - Every player in a group stays reachable on the screen; nothing is behind a tap.
- **Loading** keeps the skeleton's reserved height (rails of empty silhouette figures).
- **Players without profiles:** still not links, as now.

### Matches

- **Header:**
  - The competition picker becomes the screen's display title, in wide type over a soft band of crest light, with its caret.
  - It still opens the existing bottom sheet.
- **View switch:** Puan, Fikstür and Sonuçlar become a pill-shaped segmented control. There is one pill track, and the current option is filled `--a-panel-3`.
- **Standings:**
  - The same table and the "Tüm sütunlar" toggle.
  - ALTAIR's row gets the star-blue light band and bold figures, as now.
  - The points column uses the figure style at row size.
- **Fixtures and results:**
  - Each match is a row. The date and time are on the left, and both teams are stacked with ALTAIR in star blue.
  - The score is big in wide type on the right, coloured by outcome only on the W/D/L letter.
  - Rows link to the match page, as now.
- The footer (freshness, official source) is unchanged.

### Play

- **Hero:**
  - The stadium image becomes a taller full-bleed hero under the transparent bar.
  - "Penalty Arena." is in hero type with the tagline, and "Oyna" is the pill.
  - The pill must sit within the bottom half of the screen at 390 × 844.
- **Builder:**
  - An editorial figure section, not a row. Builder's silhouette is large (about 120 px) on its blue light, at the left.
  - At the right are "FC27 Builder" in section-title type, the approved line "FC27 oyuncunu oluştur, kaydet ve paylaş.", and an "Oluştur →" link.
- **Weekly leaderboard:**
  - Unchanged in data. The rank is muted, the name is a row title, and the score is a big figure.
  - It stays hidden when the API gives nothing.

### Club

- **Hero:**
  - The current crest at 384 px, centred or at the right, with the desktop's ray light behind it (a CSS repeating-conic plus radial glow, as in the mockup).
  - "Tek arma, ortak sorumluluk" in hero type and the existing story text, with "Hikâyemiz →".
- **Honours:** big wide figures ("10×", "5×"), each with the competition and its result.
  - The single letter "F" for a final is replaced by a clear word or figure. The builder picks one; it must read without explanation.
- **Kit:**
  - The front kit photo (`/jersey/altair-jersey-front-800.webp`, with a 480 px source for small screens) becomes a large full-bleed figure with the "Armayı taşı" copy and "Formayı gör →".
  - The current small kit image is replaced.
- **Partners, Follow, Language, Legal:** quiet sections on hairlines with sentence-case titles, as now, restyled to the new type scale.

### Tablet widths (768–900 px)

- The Home and Squad heroes switch to a split layout. The portrait sits on the right, about 55 % wide, with its height capped at about 520 px. The copy sits on the left.
- Rails show more figures; nothing else changes.
- There is no sideways page scroll at any width from 320 to 900 px.

## Constraints

These are carried over from the shell spec and earlier decisions.

- **Where changes go:**
  - All changes are in `src/mobile/`, `mobile-app.css` and new mobile assets.
  - Shared helpers may be reused but not changed in behaviour for the desktop.
  - The desktop above 900 px is pixel-identical.
- **Colour:** Atlas tokens only. There are no literal colours in `mobile-app.css`, and the existing test stays.
- **Accessibility:**
  - Touch targets are at least 44 px. Labels are at least 12 px.
  - Each screen has one `<h1>`. The hero name or title is the `<h1>` where it is the screen's title, otherwise a visually hidden `<h1>` stays.
  - Decorative images have `alt=""`. Portraits linked to a profile get their name from the link text.
  - Focus is visible.
  - Text over images meets 4.5:1. The gradients guarantee this.
  - WCAG AA is met. The existing a11y e2e suite must pass.
- **Layout stability:**
  - No layout shift: every image has width and height or an aspect ratio, and loading states keep their height.
  - No mid-word breaks. ALTAIR is `translate="no"`.
- **Performance:**
  - The Home hero image is `-720.webp` (about 40–80 KB), preloaded with `fetchpriority="high"`.
  - Rail images are `-360.webp`, lazy-loaded.
  - No PNG portrait is served.
- **Behaviour:**
  - Reduced motion is respected.
  - The tab memory, scroll restoration, back-arrow, keyboard and game-mode behaviour of the shell stay unchanged. Their e2e tests stay green.
- **Process:**
  - Nothing goes live or to `main` without the user asking.
  - Commits use explicit paths only. Never commit `.claude/`, `.agents/`, `skills-lock.json`, `output/` or `.superpowers/`.

## Left to the builder

- Exact sizes within the type scale, the gradient stops, and the hero overlay gradient.
- How the transparent top bar's state is wired (an IntersectionObserver on a sentinel at the hero's foot is suggested).
- Whether the motto gradient uses `color-mix` of existing tokens or new Atlas tokens.
- The wording for the honours "final" mark, and any new copy strings, in TR and EN, in `mobileCopy.js`.
- Component structure: for example, a shared `PortraitFigure` and `PortraitRail` for Home and Squad.
- Updating the component and e2e tests that assert the old markup. The kicker class, row structure and so on change, but the behaviours they guard stay.
