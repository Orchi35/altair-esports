import { useEffect, useState } from "react";
import { getRoutePath } from "../../app/routes.js";
import { getMobileCopy } from "../mobileCopy.js";
import { topEntries } from "./leaderboardModel.js";

export function MobilePlayView({ locale, copy, leaders }) {
  const play = copy.play;
  return (
    <main className="m-screen m-play" id="main-content" tabIndex="-1">
      <h1 className="m-sr">{copy.tabs.play}</h1>
      <section className="m-pl-hero" aria-labelledby="m-pl-penalty">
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
          <p className="m-kicker">{play.kicker}</p>
          <h2 className="m-title m-pl-title" id="m-pl-penalty">{play.penaltyTitle}</h2>
          <p className="m-pl-tagline">{play.tagline}</p>
          <a className="m-btn m-pl-cta" href={getRoutePath("penalty", locale)}>{play.cta}</a>
        </div>
      </section>
      <a className="m-row m-pl-builder" href={getRoutePath("builder", locale)}>
        <span className="m-pl-who">
          <span className="m-pl-name">{play.builderTitle}</span>
          <span className="m-pl-desc">{play.builderText}</span>
        </span>
        <span className="m-pl-arrow" aria-hidden="true">→</span>
      </a>
      {leaders.length > 0 && (
        <section className="m-pl-board" aria-labelledby="m-pl-top">
          <h2 className="m-kicker" id="m-pl-top">{play.topWeek}</h2>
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
  // One request for the weekly top; any failure or empty ranking leaves the block out.
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch("/api/penalty?period=week", { signal:AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
        if (!response.ok) return;
        const data = await response.json();
        setLeaders(topEntries(data?.entries));
      } catch {
        // No ranking to show.
      }
    })();
    return () => controller.abort();
  }, []);
  return <MobilePlayView locale={locale} copy={getMobileCopy(locale)} leaders={leaders}/>;
}
