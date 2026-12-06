import { Children, useState } from "react";
import { getLeaguePlayerImage, smallPortraitSrc } from "../../features/squad/leaguePlayerImages.js";
import { getPlayerProfileHref, getPositionName } from "../../features/squad/leagueRosterModel.js";
import { initials } from "./portraitModel.js";

const SILHOUETTE = "/builder/player-silhouette-192.webp";

// The player's own portrait, or Builder's blue-rimmed silhouette with the initials when there is no art or it fails.
function PortraitImage({ player, league }) {
  const [failed, setFailed] = useState(false);
  const image = getLeaguePlayerImage(league, player.id, player.profileId);
  if (!image?.src || failed) {
    return (
      <span className="m-pf-fallback" aria-hidden="true">
        <img className="m-pf-silhouette" src={SILHOUETTE} alt="" width="192" height="192" loading="lazy" decoding="async"/>
        <span className="m-pf-initials">{initials(player.name)}</span>
      </span>
    );
  }
  return (
    <img
      className="m-pf-img"
      src={smallPortraitSrc(image.src)}
      alt=""
      width="360"
      height="450"
      loading="lazy"
      decoding="async"
      style={{ objectPosition:image.objectPosition || "50% 0%" }}
      onError={() => setFailed(true)}
    />
  );
}

// A photographic figure: the portrait fading into the night, the name and position over the fade. No number: every
// player is shown the same way. No border and no panel. size is "rail", "small-rail" or "large".
export function PortraitFigure({ player, league, locale, copy, size = "rail" }) {
  const href = getPlayerProfileHref(player, league, locale);
  const external = Boolean(href) && !href.startsWith("/");
  const position = getPositionName(player.position, locale) || copy.noPosition;
  const className = `m-pf m-pf--${size}`;
  const content = (
    <>
      <PortraitImage player={player} league={league}/>
      <span className="m-pf-who">
        <span className="m-pf-name" translate="no">{player.name}</span>
        <span className="m-pf-pos">{position}</span>
      </span>
      {external && <span className="m-sr">{copy.newTab}</span>}
    </>
  );
  if (!href) return <div className={className}>{content}</div>;
  return (
    <a
      className={className}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {content}
    </a>
  );
}

// A sideways list that snaps figure by figure; it scrolls inside itself, never the page.
export function PortraitRail({ labelledBy, children, className = "" }) {
  return (
    <ul className={`m-rail${className ? ` ${className}` : ""}`} aria-labelledby={labelledBy}>
      {Children.toArray(children).map((child) => <li className="m-rail-item" key={child.key}>{child}</li>)}
    </ul>
  );
}

// Loading: empty silhouettes at the final size, so nothing moves when the players arrive.
export function RailSkeleton({ size = "rail", count = 3 }) {
  return (
    <ul className="m-rail m-rail--skeleton" aria-hidden="true">
      {Array.from({ length:count }, (_, index) => (
        <li className="m-rail-item" key={index}>
          <span className={`m-pf m-pf--${size} m-pf--skeleton`}>
            <span className="m-pf-fallback">
              <img className="m-pf-silhouette" src={SILHOUETTE} alt="" width="192" height="192" decoding="async"/>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
