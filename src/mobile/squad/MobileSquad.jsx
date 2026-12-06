import { useEffect, useState } from "react";
import { groupLeaguePlayers } from "../../features/squad/leagueRosterModel.js";
import { useNexRoster } from "../../hooks/useNexData.js";
import { useVpgRoster } from "../../hooks/useVpgRoster.js";
import { getMobileCopy } from "../mobileCopy.js";
import { PillSwitch } from "../shared/PillSwitch.jsx";
import { PortraitFigure, PortraitRail, RailSkeleton } from "../shared/Portrait.jsx";

const LEAGUES = ["vpg", "nex"];
const SKELETON_RAILS = [0, 1];
// A group this small reads better as large figures than as a rail with nothing to scroll to.
const RAIL_FROM = 3;

const groupId = (league, group) => `m-sq-${league}-${group.id}`;

function Group({ group, league, locale, copy }) {
  const id = groupId(league, group);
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
    <section className="m-sq-group" aria-labelledby={id} data-group={id}>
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

// The current group is the last one whose top has reached the reading line, 40% down the screen (never above the
// sticky bars); before the first reaches it, the first is.
function useCurrentGroup(ids) {
  const key = ids.join(" ");
  // The current group belongs to one list of groups; a new list (another league) starts on its first group.
  const [seen, setSeen] = useState({ key, id:ids[0] || null });
  const current = seen.key === key ? seen.id : ids[0] || null;
  const setCurrent = (id) => setSeen({ key, id });
  useEffect(() => {
    const list = key ? key.split(" ") : [];
    if (!list.length) return undefined;
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = Math.max((document.querySelector(".m-sq-jump")?.getBoundingClientRect().bottom ?? 0) + 24, window.innerHeight * .4);
      let found = list[0];
      for (const id of list) {
        const section = document.querySelector(`[data-group="${id}"]`);
        if (section && section.getBoundingClientRect().top <= line) found = id;
      }
      setSeen({ key, id:found });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    frame = requestAnimationFrame(read);
    window.addEventListener("scroll", onScroll, { passive:true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);
  return [current, setCurrent];
}

// Positions in one sticky row of glass under the top bar: a tap brings the group under the bars, and the chip of
// the group being read is lit as the page scrolls.
function JumpBar({ groups, league, label, current, onJump }) {
  return (
    <nav className="m-sq-jump" aria-label={label}>
      <div className="m-sq-jump-track">
        {groups.map((group) => {
          const id = groupId(league, group);
          return (
            <button type="button" key={id} aria-current={id === current ? "true" : undefined} onClick={() => onJump(id)}>{group.label}</button>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileSquadView({ locale, copy, league, onLeague, feed }) {
  const squad = copy.squad;
  const { data, loading, error, refetch } = feed;
  const players = data?.players || [];
  const groups = groupLeaguePlayers(players, locale);
  const waiting = loading && !data;
  const ids = waiting ? [] : groups.map((group) => groupId(league, group));
  const [current, setCurrent] = useCurrentGroup(ids);
  let note = null;
  if (waiting) note = squad.loading;
  else if (error) note = data ? squad.stale : squad.unavailable;
  else if (!players.length) note = squad.empty;

  const jump = (id) => {
    setCurrent(id);
    document.querySelector(`[data-group="${id}"]`)?.scrollIntoView({ block:"start", behavior:"smooth" });
  };

  return (
    <main className="m-screen m-squad" id="main-content" tabIndex="-1">
      {/* The squad opens on its own name, not on one player: the title large in crest light, the league and its
          size under it, then the league switch. Every player gets the same portrait below. */}
      <header className="m-sq-header">
        <h1 className="m-sq-title">{squad.title}</h1>
        <p className="m-sq-sub">{squad.leagues[league]}{players.length > 0 ? ` · ${squad.count(players.length)}` : ""}</p>
        <PillSwitch label={squad.leagueLabel} options={LEAGUES.map((id) => ({ id, label:squad.leagues[id] }))} value={league} onChange={onLeague}/>
      </header>
      {groups.length > 1 && !waiting && <JumpBar groups={groups} league={league} label={squad.positionsLabel} current={current} onJump={jump}/>}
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
