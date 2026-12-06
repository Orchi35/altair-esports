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
    <main className="m-screen m-play" id="main-content" tabIndex="-1">
      <h1 className="m-sr">{copy.tabs.play}</h1>
      <section className="m-pl-hero" aria-labelledby="m-pl-penalty" ref={heroRef}>
        <div className="m-pl-media">
          <img
            className="m-pl-img"
            src="/games/penalty/stadium-v1.webp"
            alt=""
            width="1536"
            height="1024"
            decoding="async"
          />
        </div>
        <div className="m-pl-copy">
          <h2 className="m-title m-pl-title" id="m-pl-penalty">{play.penaltyTitle}</h2>
          <p className="m-pl-tagline">{play.tagline}</p>
          <a className="m-btn m-pl-cta" href={getRoutePath("penalty", locale)}>{play.cta}</a>
        </div>
      </section>
      <a className="m-row m-pl-builder" href={getRoutePath("builder", locale)}>
        {/* Builder's own blank-player silhouette, so the row shows what the tool makes. */}
        <img className="m-pl-figure" src="/builder/player-silhouette-192.webp" alt="" width="192" height="192" decoding="async" loading="lazy"/>
        <span className="m-pl-who">
          <span className="m-pl-name">{play.builderTitle}</span>
          <span className="m-pl-desc">{play.builderText}</span>
        </span>
        <span className="m-pl-arrow" aria-hidden="true">→</span>
      </a>
      {leaders.length > 0 && (
        <section className="m-pl-board" aria-labelledby="m-pl-top">
          <h2 className="m-label" id="m-pl-top">{play.topWeek}</h2>
          <ol className="m-pl-list">
            {leaders.map((entry, index) => (
              <li className="m-pl-leader" key={`${entry.playerId}-${index}`}>
                <span className="m-pl-rank">{index + 1}</span>
                <span className="m-pl-player" translate="no">{entry.playerId}</span>
                <span className="m-pl-score">{entry.score}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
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
