import { useEffect, useRef, useState } from "react";
import { getRoutePath } from "../../app/routes.js";
import { getMobileCopy } from "../mobileCopy.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";
import { loadWeeklyLeaders } from "./leaderboardModel.js";

export function MobilePlayView({ locale, copy, leaders }) {
  const play = copy.play;
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);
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
        <h1 className="m-hero-title">{copy.tabs.play}</h1>
        <div className="m-hero-copy">
          <h2 className="m-motto m-pl-title" id="m-pl-penalty">{play.penaltyTitle}</h2>
          <p className="m-pl-tagline">{play.tagline}</p>
          <a className="m-btn m-pl-cta" href={getRoutePath("penalty", locale)}>{play.cta}</a>
        </div>
      </section>
      <div className="m-pl-body">
        {/* Builder as an editorial figure: its own blank player in blue light, then what it does and the way in. */}
        <section className="m-pl-builder" aria-labelledby="m-pl-builder">
          <span className="m-pl-figure" aria-hidden="true">
            <img src="/builder/player-silhouette-192.webp" alt="" width="192" height="192" decoding="async" loading="lazy"/>
          </span>
          <div className="m-pl-who">
            <h2 className="m-section-title" id="m-pl-builder">{play.builderTitle}</h2>
            <p className="m-pl-desc">{play.builderText}</p>
            <a className="m-link m-pl-create" href={getRoutePath("builder", locale)}>{play.builderLink}<span aria-hidden="true">&nbsp;→</span></a>
          </div>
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
  return <MobilePlayView locale={locale} copy={getMobileCopy(locale)} leaders={leaders}/>;
}
