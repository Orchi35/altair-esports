import { useState } from "react";
import { getLeaguePlayerImage, portraitSrcSet } from "./leaguePlayerImages.js";

// Wall cards are a third of the page (up to about 400px); see .league-squad-grid.
const PORTRAIT_SIZES = "(max-width: 680px) 50vw, (max-width: 1240px) 30vw, 400px";

function Portrait({ image, name, fallback, sizes }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  const srcSet = portraitSrcSet(image.src);
  return <div className="league-player-image"><img src={image.src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={name} width="720" height="900" loading="lazy" decoding="async" style={{ objectPosition:image.objectPosition || "50% 50%" }} onError={() => setFailed(true)}/></div>;
}

/** Verified portrait by league and stable provider ID. `fallback` renders when no portrait exists or it fails to load. */
export function LeaguePlayerImage({ league, player, fallback = null, sizes = PORTRAIT_SIZES }) {
  const image = getLeaguePlayerImage(league, player.id, player.profileId);
  return image?.src ? <Portrait key={image.src} image={image} name={player.name} fallback={fallback} sizes={sizes}/> : fallback;
}
