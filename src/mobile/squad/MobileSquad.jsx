import { useRef, useState } from "react";
import { getLeaguePlayerImage } from "../../features/squad/leaguePlayerImages.js";
import { getPlayerProfileHref, getPositionName, getStatBests, groupLeaguePlayers } from "../../features/squad/leagueRosterModel.js";
import { useNexRoster } from "../../hooks/useNexData.js";
import { useVpgRoster } from "../../hooks/useVpgRoster.js";
import { getMobileCopy } from "../mobileCopy.js";
import { PortraitFigure, PortraitRail, RailSkeleton } from "../shared/Portrait.jsx";
import { mostAppearances } from "../shared/portraitModel.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";

const LEAGUES = ["vpg", "nex"];
const SKELETON_RAILS = [0, 1];
// A group this small reads better as large figures than as a rail with nothing to scroll to.
const RAIL_FROM = 3;

// VPG opens on the player with the most appearances, full bleed. The screen's h1 sits small at the top left; the
// player's name is the section heading, and links to the profile.
function SquadHero({ player, image, locale, copy, heroRef, title }) {
  const href = player ? getPlayerProfileHref(player, "vpg", locale) : null;
  const position = player ? getPositionName(player.position, locale) || copy.noPosition : null;
  return (
    <section className="m-hero m-sq-hero" aria-labelledby={player ? "m-sq-hero-name" : undefined} ref={heroRef}>
      {image && (
        <img
          className="m-hero-img"
          src={image.src}
          alt=""
          width="720"
          height="900"
          decoding="async"
          fetchPriority="high"
          style={{ objectPosition:image.objectPosition || "50% 0%" }}
        />
      )}
      {title}
      {player && (
        <div className="m-hero-copy">
          <p className="m-label m-sq-hero-label">{copy.mostApps} · VPG</p>
          <h2 className="m-sq-hero-name m-display" id="m-sq-hero-name">
            {href ? <a href={href} translate="no">{player.name}</a> : <span translate="no">{player.name}</span>}
          </h2>
          <p className="m-sq-hero-figures">
            <span className="m-sq-hero-fig">
              <span className="m-figure">{player.apps}</span>
              <span className="m-sq-hero-unit">{copy.stats.apps}</span>
            </span>
            <span className="m-sq-hero-fig m-sq-hero-fig--pos">{position}</span>
          </p>
        </div>
      )}
    </section>
  );
}

function Group({ group, league, locale, copy, bests }) {
  const id = `m-sq-${league}-${group.id}`;
  const figures = (size) => group.players.map((player, index) => (
    <PortraitFigure
      key={player.id || player.profileUrl || `${player.name}-${index}`}
      player={player}
      league={league}
      locale={locale}
      copy={copy}
      bests={bests}
      size={size}
    />
  ));
  const rail = group.players.length >= RAIL_FROM;
  return (
    <section className="m-sq-group" aria-labelledby={id}>
      <h2 className="m-label m-sq-head" id={id}>{group.label}<span className="m-sq-count"> · {copy.count(group.players.length)}</span></h2>
      {rail ? (
        <PortraitRail labelledBy={id}>{figures("small-rail")}</PortraitRail>
      ) : (
        <ul className={`m-sq-large m-sq-large--${group.players.length}`} aria-labelledby={id}>
          {figures("large").map((figure) => <li className="m-sq-large-item" key={figure.key}>{figure}</li>)}
        </ul>
      )}
    </section>
  );
}

export function MobileSquadView({ locale, copy, league, onLeague, feed }) {
  const squad = copy.squad;
  const { data, loading, error, refetch } = feed;
  const players = data?.players || [];
  const groups = groupLeaguePlayers(players, locale);
  const bests = getStatBests(players);
  const waiting = loading && !data;
  let note = null;
  if (waiting) note = squad.loading;
  else if (error) note = data ? squad.stale : squad.unavailable;
  else if (!players.length) note = squad.empty;

  // VPG's hero is the most capped player with art. While VPG loads, the hero's space is held, so the list below
  // does not jump when the portrait arrives; Nex has no portraits and gets a band of crest light instead.
  const capped = league === "vpg" ? mostAppearances(players) : null;
  const cappedImage = capped ? getLeaguePlayerImage("vpg", capped.id, capped.profileId) : null;
  const heroPlayer = cappedImage?.src ? capped : null;
  const heroImage = heroPlayer ? cappedImage : null;
  const showHero = league === "vpg" && (waiting || Boolean(heroPlayer));
  const heroRef = useRef(null);
  useHeroOverlay(heroRef, showHero);
  const title = <h1 className="m-hero-title">{squad.title}</h1>;

  return (
    <main className={`m-screen m-squad${showHero ? " m-screen--hero" : ""}`} id="main-content" tabIndex="-1">
      {showHero ? (
        <SquadHero player={heroPlayer} image={heroImage} locale={locale} copy={squad} heroRef={heroRef} title={title}/>
      ) : (
        <div className="m-sq-band">{title}</div>
      )}
      <div className="m-sq-content">
        <div className="m-seg" role="group" aria-label={squad.leagueLabel}>
          {LEAGUES.map((id) => (
            <button type="button" key={id} aria-pressed={id === league} onClick={() => onLeague(id)}>{squad.leagues[id]}</button>
          ))}
        </div>
        <div className="m-sq-body" aria-busy={waiting || undefined}>
          {waiting && SKELETON_RAILS.map((key) => (
            <div className="m-sq-group" key={key} aria-hidden="true">
              <p className="m-label m-sq-head">&nbsp;</p>
              <RailSkeleton size="small-rail"/>
            </div>
          ))}
          {!waiting && groups.map((group) => (
            <Group key={group.id} group={group} league={league} locale={locale} copy={squad} bests={bests}/>
          ))}
        </div>
        {note && <p className="m-sq-note" role="status">{note}</p>}
        {error && <button type="button" className="m-btn m-btn--outline" onClick={refetch}>{squad.retry}</button>}
      </div>
    </main>
  );
}

// The league choice survives a trip to another tab, so the restored scroll position lands on the same list.
const remembered = { league:"vpg" };

export function MobileSquad({ locale }) {
  // Both feeds start fetching on mount, so switching league is instant; the desktop squad has no URL hash for it.
  const vpg = useVpgRoster();
  const nex = useNexRoster();
  const [league, setLeague] = useState(() => remembered.league);
  const choose = (id) => {
    remembered.league = id;
    setLeague(id);
  };
  return <MobileSquadView locale={locale} copy={getMobileCopy(locale)} league={league} onLeague={choose} feed={league === "nex" ? nex : vpg}/>;
}
