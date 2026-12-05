import { useState } from "react";
import { getLeaguePlayerImage, smallPortraitSrc } from "../../features/squad/leaguePlayerImages.js";
import { getPlayerProfileHref, getPositionName, getStandoutStat, getStatBests, groupLeaguePlayers } from "../../features/squad/leagueRosterModel.js";
import { useNexRoster } from "../../hooks/useNexData.js";
import { useVpgRoster } from "../../hooks/useVpgRoster.js";
import { getMobileCopy } from "../mobileCopy.js";

const LEAGUES = ["vpg", "nex"];
const SKELETON_ROWS = [0, 1, 2];

function initials(name) {
  return String(name || "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "AL";
}

// A small editorial figure, not a framed card. Players without art, or art that fails, get initials.
function Portrait({ player, league }) {
  const [failed, setFailed] = useState(false);
  const image = getLeaguePlayerImage(league, player.id, player.profileId);
  if (!image?.src || failed) return <span className="m-sq-mono" aria-hidden="true">{initials(player.name)}</span>;
  return (
    <img
      className="m-sq-photo"
      src={smallPortraitSrc(image.src)}
      alt=""
      width="38"
      height="46"
      loading="lazy"
      decoding="async"
      style={{ objectPosition:image.objectPosition || "50% 0%" }}
      onError={() => setFailed(true)}
    />
  );
}

function PlayerRow({ player, league, locale, copy, bests }) {
  const href = getPlayerProfileHref(player, league, locale);
  const external = Boolean(href) && !href.startsWith("/");
  const { stat, value } = getStandoutStat(player, bests);
  // getStandoutStat falls back to 0 apps; a number the feed never gave is left blank, not shown as 0.
  const shown = Number.isFinite(player[stat]) ? value : null;
  const position = getPositionName(player.position, locale) || copy.noPosition;
  const content = (
    <>
      <Portrait player={player} league={league}/>
        <span className="m-sq-who">
          <span className="m-sq-name" translate="no">{player.name}</span>
          <span className="m-sq-pos">{position}</span>
        </span>
        {shown !== null && (
          <span className="m-sq-stat">
            <span className="m-sq-num">{shown}</span>
            <span className="m-sq-unit">{copy.stats[stat]}</span>
          </span>
        )}
        {external && <span className="m-sr">{copy.newTab}</span>}
    </>
  );
  // A player with no profile to open is shown, but is not a link.
  if (!href) return <li className="m-sq-item"><div className="m-sq-row m-sq-row--static">{content}</div></li>;
  return (
    <li className="m-sq-item">
      <a
        className="m-sq-row"
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
      >
        {content}
      </a>
    </li>
  );
}

function SkeletonRows() {
  return (
    <ul className="m-sq-list" aria-hidden="true">
      {SKELETON_ROWS.map((key) => (
        <li className="m-sq-item" key={key}>
          <span className="m-sq-row m-sq-row--skeleton"><span className="m-sq-mono"/></span>
        </li>
      ))}
    </ul>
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

  return (
    <main className="m-screen m-squad" id="main-content" tabIndex="-1">
      <h1 className="m-sr">{squad.title}</h1>
      <div className="m-seg" role="group" aria-label={squad.leagueLabel}>
        {LEAGUES.map((id) => (
          <button type="button" key={id} aria-pressed={id === league} onClick={() => onLeague(id)}>{squad.leagues[id]}</button>
        ))}
      </div>
      <div className="m-sq-body" aria-busy={waiting || undefined}>
        {waiting && <SkeletonRows/>}
        {!waiting && groups.map((group) => (
          <section className="m-sq-group" key={group.id} aria-labelledby={`m-sq-${league}-${group.id}`}>
            <h2 className="m-kicker m-sq-kicker" id={`m-sq-${league}-${group.id}`}>{group.label}</h2>
            <ul className="m-sq-list">
              {group.players.map((player, index) => (
                <PlayerRow key={player.id || player.profileUrl || `${player.name}-${index}`} player={player} league={league} locale={locale} copy={squad} bests={bests}/>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {note && <p className="m-sq-note" role="status">{note}</p>}
      {error && <button type="button" className="m-btn m-btn--outline" onClick={refetch}>{squad.retry}</button>}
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
