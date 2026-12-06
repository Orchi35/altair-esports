# Mobile visual strength: logo and display type

Date: 2026-12-06 · Status: approved (short design) · Builds on `2026-12-05-mobile-app-shell-design.md`

## Intent

The phone shell works, but it looks weaker than the desktop. There are two reasons. The large crest on Home is the old 3D logo (`logo-3d-*`), while the desktop uses the current brand mark. The phone also sets every heading in regular-width Archivo, while the desktop sets its display text in Archivo's wide cut (`font-stretch: var(--a-wide)`). The user wants the phone to carry the same brand strength, through the current logo and stronger type.

## Decisions

These were made with the user on 2026-12-06.

- **Type:** use wide Archivo, the desktop Atlas display type. Display text on phones uses `font-stretch: var(--a-wide)` with heavier weights, and every number uses tabular figures. It applies to:
  - the motto;
  - tab-root screen titles;
  - team names;
  - the countdown;
  - the league position;
  - standings points;
  - squad names and standout numbers;
  - honours counts;
  - the Play and Club headings.

  Body copy stays regular-width Archivo at 15 px or more. No second family is added.
- **Crest:** the Home crest becomes large and sits with the motto. The current brand mark (`altair-brand-logo.png`, the same image as the desktop hero and `logo-ui.png`) sits large at the top right of the Home intro, with a soft ALTAIR-blue light behind it. The motto sits in front of it in wide type. This is the screen's one strong moment; everything after it stays quiet.
- **Top bar:**
  - Home shows the crest with the metallic wordmark (`altair-wordmark.svg`), as in the desktop nav.
  - Tab roots show the crest and a larger wide title.
  - Detail pages keep the back arrow.

## Constraints

- Desktop is untouched. All changes live in `src/mobile/` and `mobile-app.css`.
- The rules from the mobile shell spec still apply:
  - no boxed tiles;
  - Atlas tokens only;
  - labels at least 12 px;
  - 44 px touch targets;
  - no layout shift (images keep fixed sizes, loading states keep their height);
  - no sideways scroll at 320 to 820 px;
  - no mid-word breaks;
  - reduced motion respected.
- Phone-sized WebP/AVIF crops of the brand mark are generated, so a phone does not download the 290 KB PNG.

## Left to the builder

- Exact sizes and weights per element, within the type scale.
- How the light behind the crest is drawn, as a CSS gradient.
- Image sizes for the crest crops.

## Second pass: mobile-app-ui-design skill

These changes apply the installed `mobile-app-ui-design` skill, within the constraints above.

- **Values over labels:** the Home rows now set their values as large wide figures:
  - the last score;
  - the league place;
  - the points, with a small muted unit next to them, as in the squad list.
- **Tap feedback:**
  - Buttons scale slightly when pressed.
  - Tab icons scale slightly when pressed.
  - Links dim when pressed.
  - Reduced motion turns the scaling off.
- **Current tab:** the current tab shows a short bar of ALTAIR-blue light on the top edge of the tab bar, as well as its colour.
- **Filled button:** it has a thin light top edge and a soft glow in the club blue. Outline buttons get a faint ice tint.
- **Play:** the Builder row shows Builder's own silhouette (`/builder/player-silhouette-192.webp`, 8 KB) on a soft blue light, so the row shows what the tool makes.
- **Spacing:** the odd gaps moved onto the 4/8 px grid:
  - 18 px became 16 px;
  - 22 px became 24 px;
  - 14 px became 16 px;
  - 9 px became 8 px;
  - 28 px became 32 px.
- **Not taken from the skill:** these conflict with the Atlas rules:
  - rounded cards;
  - glassmorphism panels;
  - emoji;
  - a four-size type cap. The display scale needs the countdown, title and row steps.
