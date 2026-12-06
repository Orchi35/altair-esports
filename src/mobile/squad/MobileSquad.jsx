import { useState } from "react";
import { groupLeaguePlayers } from "../../features/squad/leagueRosterModel.js";
import { useNexRoster } from "../../hooks/useNexData.js";
import { useVpgRoster } from "../../hooks/useVpgRoster.js";
import { getMobileCopy } from "../mobileCopy.js";
import { PortraitFigure, PortraitRail, RailSkeleton } from "../shared/Portrait.jsx";

const LEAGUES = ["vpg", "nex"];
const SKELETON_RAILS = [0, 1];
// A group this small reads better as large figures than as a rail with nothing to scroll to.
const RAIL_FROM = 3;

function Group({ group, league, locale, copy }) {
  const id = `m-sq-${league}-${group.id}`;
  const figures = (size) => group.players.map((player, index) => (
    <PortraitFigure
      key={player.id || player.profileUrl || `${player.name}-${index}`}
      player={player}
      league={league}
      locale={locale}
      copy={copy}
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
  const waiting = loading && !data;
  let note = null;
  if (waiting) note = squad.loading;
  else if (error) note = data ? squad.stale : squad.unavailable;
  else if (!players.length) note = squad.empty;

  return (
    <main className="m-screen m-squad" id="main-content" tabIndex="-1">
      {/* The squad opens on its own name, not on one player: the title large in crest light, the league and its
          size under it, then the league switch. Every player gets the same portrait below. */}
      <header className="m-sq-header">
        <h1 className="m-sq-title">{squad.title}</h1>
        <p className="m-sq-sub">{squad.leagues[league]}{players.length > 0 ? ` · ${squad.count(players.length)}` : ""}</p>
        <div className="m-seg m-seg--pills" role="group" aria-label={squad.leagueLabel}>
          {LEAGUES.map((id) => (
            <button type="button" key={id} aria-pressed={id === league} onClick={() => onLeague(id)}>{squad.leagues[id]}</button>
          ))}
        </div>
      </header>
      <div className="m-sq-content">
        <div className="m-sq-body" aria-busy={waiting || undefined}>
          {waiting && SKELETON_RAILS.map((key) => (
            <div className="m-sq-group" key={key} aria-hidden="true">
              <p className="m-label m-sq-head">&nbsp;</p>
              <RailSkeleton size="small-rail"/>
            </div>
          ))}
          {!waiting && groups.map((group) => (
            <Group key={group.id} group={group} league={league} locale={locale} copy={squad}/>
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
