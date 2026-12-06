import { useEffect, useRef, useState } from "react";
import { getRoutePath } from "../../app/routes.js";
import { MAX_ROUND_POINTS } from "../../pages/penalty/shotModel.js";
import { getMobileCopy } from "../mobileCopy.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";
import { loadWeeklyLeaders } from "./leaderboardModel.js";

// The game's rules as the entry states them: ten penalties a game (the tagline says it too), a Panenka scores
// double, and the most a game can score.
const SHOTS = 10;
const BEST_KEY = "altair.penalty.best";
// The Builder's archetypes, one emblem each (as in its data: 1.png to 13.png), without loading the data itself.
const ARCHETYPE_EMBLEMS = Array.from({ length:13 }, (_, index) => `/builder/archetypes/${index + 1}.png`);

function readDeviceBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function MobilePlayView({ locale, copy, leaders, best = 0 }) {
  const play = copy.play;
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);
  const facts = [
    [SHOTS, play.facts.shots],
    ["×2", play.facts.panenka],
    [MAX_ROUND_POINTS, play.facts.top],
  ];
  return (
    <main className="m-screen m-play m-screen--hero" id="main-content" tabIndex="-1">
      {/* The stadium full bleed under the clear bar; the game's name, its line and the one pill sit at its foot. */}
      <section className="m-hero m-pl-hero" aria-labelledby="m-pl-penalty" ref={heroRef}>
        <img
          className="m-hero-img m-pl-img"
          src="/games/penalty/stadium-v1.webp"
          alt=""
          width="1536"
          height="1024"
          decoding="async"
          fetchPriority="high"
        />
        {/* The game's own ball on the spot, in a pool of floodlight: the screen says "penalty" before any word. */}
        <span className="m-pl-spot" aria-hidden="true">
          <img className="m-pl-ball" src="/games/penalty/ball-v1.webp" alt="" width="512" height="512" decoding="async"/>
        </span>
        <h1 className="m-hero-title">{copy.tabs.play}</h1>
        <div className="m-hero-copy">
          <h2 className="m-motto m-pl-title" id="m-pl-penalty">{play.penaltyTitle}</h2>
          <p className="m-pl-tagline">{play.tagline}</p>
          <div className="m-pl-go">
            <a className="m-btn m-pl-cta" href={getRoutePath("penalty", locale)}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>
              {play.cta}
            </a>
            {best > 0 && <p className="m-pl-best">{play.best} <strong className="m-figure">{best}</strong></p>}
          </div>
        </div>
      </section>
      {/* How the game is played, as three figures on one line under the stadium. */}
      <dl className="m-pl-facts">
        {facts.map(([figure, label]) => (
          <div className="m-pl-fact" key={label}><dt className="m-figure">{figure}</dt><dd>{label}</dd></div>
        ))}
      </dl>
      <div className="m-pl-body">
        {/* Builder is a game of its own, so it opens its own chapter: a title of Penalty Arena's rank, its blank
            player standing over the row of archetype emblems it is built from, the three steps of a build and its
            own button. */}
        <section className="m-pl-builder" aria-labelledby="m-pl-builder">
          <h2 className="m-motto m-pl-title" id="m-pl-builder">{play.builderTitle}</h2>
          <p className="m-pl-desc">{play.builderText}</p>
          <div className="m-pl-stage" aria-hidden="true">
            <span className="m-pl-figure">
              <img src="/builder/player-silhouette-192.webp" alt="" width="192" height="192" decoding="async" loading="lazy"/>
            </span>
            <ul className="m-pl-emblems">
              {ARCHETYPE_EMBLEMS.map((src) => <li key={src}><img src={src} alt="" width="128" height="128" decoding="async" loading="lazy"/></li>)}
            </ul>
          </div>
          <ol className="m-pl-steps">
            {play.builderSteps.map(([step, detail]) => (
              <li key={step}><strong>{step}</strong><span>{detail(ARCHETYPE_EMBLEMS.length)}</span></li>
            ))}
          </ol>
          <a className="m-btn m-btn--outline m-pl-create" href={getRoutePath("builder", locale)}>{play.builderLink}</a>
        </section>
        {leaders.length > 0 && (
          <section className="m-pl-board" aria-labelledby="m-pl-top">
            <h2 className="m-label" id="m-pl-top">{play.topWeek}</h2>
            <ol className="m-pl-list">
              {leaders.map((entry, index) => (
                <li className="m-pl-leader" key={`${entry.playerId}-${index}`}>
                  <span className="m-pl-rank">{index + 1}</span>
                  <span className="m-pl-player" translate="no">{entry.playerId}</span>
                  <span className="m-figure m-pl-score">{entry.score}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}

export function MobilePlay({ locale }) {
  const [leaders, setLeaders] = useState([]);
  // One request for the weekly top; no ranking means the block is left out. The timeout and unmount share one
  // controller (AbortSignal.any / AbortSignal.timeout are missing on older Safari and Chrome).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    loadWeeklyLeaders(fetch, controller.signal).then((entries) => {
      if (!controller.signal.aborted) setLeaders(entries);
    });
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);
  // The best score Penalty Arena kept on this device, read once when the screen opens.
  const [best] = useState(readDeviceBest);
  return <MobilePlayView locale={locale} copy={getMobileCopy(locale)} leaders={leaders} best={best}/>;
}
