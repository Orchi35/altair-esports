import { useEffect, useId, useMemo, useRef, useState } from "react";
import { localeToLangCode } from "../../app/routes.js";
import { signed } from "../../features/match-center/matchViews.js";
import { useNexData } from "../../hooks/useNexData.js";
import { useVpgCupData } from "../../hooks/useVpgCupData.js";
import { useVpgData } from "../../hooks/useVpgData.js";
import { formatLastUpdated, formatTimezoneLabel } from "../../utils/dateTime.js";
import { getMobileCopy } from "../mobileCopy.js";
import { getMatchesViewFromHash } from "../mobileRoutes.js";
import { PillSwitch } from "../shared/PillSwitch.jsx";
import { CompetitionSheet } from "./CompetitionSheet.jsx";
import { getCompetition, getRememberedCompetition, MATCH_VIEWS, rememberCompetition, selectCompetitionView } from "./competitionModel.js";
import { groupMatchesByDay } from "./matchDays.js";
import { pointShare, standingsGaps } from "./standingsModel.js";

const TIMEZONE = "Europe/Istanbul";
const SOURCE_COPY = Object.freeze({ "vpg-elite":"vpg", "vpg-cup":"vpg", nex:"nex", "eml-archive":"eml" });
const BASE_COLUMNS = ["position", "name", "played", "goalDifference", "points"];
const RECORD_COLUMNS = ["won", "drawn", "lost"];
const GOAL_COLUMNS = ["goalsFor", "goalsAgainst"];

function formatDate(value, locale, options) {
  const date = new Date(value || "");
  if (!value || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", { timeZone:TIMEZONE, ...options }).format(date);
}

function cell(value, key) {
  if (value === null || value === undefined) return "—";
  return key === "goalDifference" ? signed(value) : value;
}

// The default table is #, team, played, goal difference and points; "All columns" adds the record,
// and goals for and against when the feed has them (VPG does not, Nex and EML do).
function tableColumns(rows, allColumns) {
  if (!allColumns) return BASE_COLUMNS;
  const goals = rows.some((row) => row.goalsFor !== null || row.goalsAgainst !== null);
  return ["position", "name", "played", ...RECORD_COLUMNS, ...(goals ? GOAL_COLUMNS : []), "goalDifference", "points"];
}

// Competitions whose table has had its first data render this page load. The ALTAIR auto-scroll only
// runs then, so coming back to the tab keeps the restored scroll position.
const altairShown = new Set();

// Whether MobileApp restored a non-zero scroll position when this screen mounted. MobileApp restores in
// a layout effect, which runs before every effect of the screen, so the first reader (the screen's mount
// effect, or the table's effect when data is already there) sees the restored position and keeps it.
function readRestored(restoredRef) {
  if (restoredRef.current === null) restoredRef.current = window.scrollY > 0;
  return restoredRef.current;
}

// ALTAIR's place before the table: the rank large, the name, then points, played and goal difference,
// and under them the race around it: the leader, the place above and the place below, in points.
function Spot({ row, rows, copy }) {
  const [figure, word] = copy.place(row.position);
  const parts = [
    row.points !== null && row.points !== undefined ? copy.spot.points(row.points) : null,
    row.played !== null && row.played !== undefined ? copy.spot.played(row.played) : null,
    row.goalDifference !== null && row.goalDifference !== undefined ? copy.spot.goalDifference(signed(row.goalDifference)) : null,
  ].filter(Boolean);
  const gaps = standingsGaps(rows, row);
  return (
    <div className="m-mx-spot">
      <p className="m-mx-spot-rank"><span className="m-figure">{figure}</span> <span className="m-mx-spot-label">{word}</span></p>
      <p className="m-mx-spot-copy">
        <span className="m-mx-spot-name" translate="no">{row.name}</span>
        {parts.length > 0 && <span className="m-mx-spot-line">{parts.join(" · ")}</span>}
      </p>
      {gaps.length > 0 && (
        <ul className="m-mx-gaps">
          {gaps.map((gap) => {
            const [before, lit, after] = gap.points === 0
              ? copy.gaps.level(gap.position)
              : gap.kind === "leader" ? copy.gaps.leader(gap.points) : copy.gaps[gap.kind](gap.position, gap.points);
            return <li key={gap.kind} className={`m-mx-gap m-mx-gap--${gap.kind}`}>{before}<strong>{lit}</strong>{after}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

function Standings({ rows, label, copy, competition, restoredRef, mountCompetition }) {
  const [allColumns, setAllColumns] = useState(false);
  const tableId = useId();
  const altairRef = useRef(null);
  const columns = tableColumns(rows, allColumns);

  // On the first data render of a competition, bring the ALTAIR row into view if it is off screen.
  // A position MobileApp restored for this visit wins, even when the data arrives after it, for the
  // competition the reader came back to. A competition chosen afterwards has no restored position.
  useEffect(() => {
    const row = altairRef.current;
    if (!row || altairShown.has(competition)) return;
    altairShown.add(competition);
    if (competition === mountCompetition && readRestored(restoredRef)) return;
    const rect = row.getBoundingClientRect();
    // The row is hidden while it is under the top bar, the sticky view band or the sticky table head.
    const band = document.querySelector(".m-mx-bar") || document.querySelector(".m-topbar");
    const head = document.querySelector(".m-table thead")?.getBoundingClientRect().height ?? 0;
    const top = (band?.getBoundingClientRect().bottom ?? 0) + head;
    const bottom = document.querySelector(".m-tabbar")?.getBoundingClientRect().top ?? window.innerHeight;
    if (rect.top < top || rect.bottom > bottom) row.scrollIntoView({ block:"center", behavior:"instant" });
  }, [competition, mountCompetition, restoredRef]);

  const altair = rows.find((row) => row.isAltair);
  const topPoints = Math.max(0, ...rows.map((row) => (Number.isFinite(row.points) ? row.points : 0)));
  return (
    <>
      {altair && Number.isFinite(altair.position) && <Spot row={altair} rows={rows} copy={copy}/>}
      <div className="m-mx-meta">
        <p className="m-mx-count">{copy.teams(rows.length)}</p>
        <button
          type="button"
          className="m-mx-columns"
          aria-pressed={allColumns}
          aria-controls={tableId}
          onClick={() => setAllColumns((value) => !value)}
        >
          {copy.allColumns}
        </button>
      </div>
      <div
        className={`m-table-wrap${allColumns ? " m-table-wrap--all" : ""}`}
        role="region"
        aria-label={copy.scrollLabel}
        tabIndex={allColumns ? 0 : undefined}
      >
        <table className="m-table" id={tableId}>
          <caption className="m-sr">{label} · {copy.standingsTitle}</caption>
          <thead>
            <tr>
              {columns.map((key) => {
                const [short, full] = copy.columns[key];
                return (
                  <th scope="col" key={key} className={`m-col-${key}`}>
                    {short === full ? short : <><span aria-hidden="true">{short}</span><span className="m-sr">{full}</span></>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.position}-${row.name}`}
                style={{ "--m-share":pointShare(row, topPoints) }}
                ref={row.isAltair ? altairRef : undefined}
                className={row.isAltair ? "is-altair" : undefined}
                aria-current={row.isAltair ? "true" : undefined}
              >
                {columns.map((key) => (key === "name"
                  ? <th scope="row" key={key} className="m-col-name" translate={row.isAltair ? "no" : undefined}>{row.name}</th>
                  : <td key={key} className={`m-col-${key}`}>{cell(row[key], key)}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// The day is the heading above the rows, so a fixture shows its kick-off only.
function MatchWhen({ match, locale }) {
  const time = formatDate(match.startsAt, locale, { hour:"2-digit", minute:"2-digit", hour12:false });
  if (!time) return null;
  return <span className="m-mx-when"><time className="m-mx-time" dateTime={match.startsAt}>{time}</time></span>;
}

function Side({ name, goals, altair, lead }) {
  return (
    <span className={`m-mx-side${altair ? " m-mx-side--altair" : ""}${lead ? " m-mx-side--lead" : ""}`}>
      <span className="m-mx-name" translate={altair ? "no" : undefined}>{name}</span>
      {goals !== null && <span className="m-figure m-mx-goals">{goals}</span>}
    </span>
  );
}

function MatchRows({ matches, view, locale, copy, first }) {
  return (
    <ol className={`m-mx-list m-mx-list--${view}`}>
      {matches.map((match, index) => {
        const [short, full] = match.outcome ? copy.outcomes[match.outcome] : [];
        const home = match.score ? match.score.home : null;
        const away = match.score ? match.score.away : null;
        const decided = Number.isFinite(home) && Number.isFinite(away) && home !== away;
        // The first fixture is the next match; a result carries its outcome so the row can show it.
        const next = view === "fixtures" && first && index === 0;
        const modifier = next ? " m-mx-item--next" : match.outcome ? ` m-mx-item--${match.outcome}` : "";
        return (
          <li key={match.id} className={`m-mx-item${modifier}`}>
            <a
              className="m-mx-match"
              href={match.href}
              target={match.external ? "_blank" : undefined}
              rel={match.external ? "noopener noreferrer" : undefined}
            >
              {view === "fixtures" && (
                <span className="m-mx-lead">
                  {next && <span className="m-mx-flag">{copy.next}</span>}
                  <MatchWhen match={match} locale={locale}/>
                </span>
              )}
              <span className="m-mx-teams">
                <Side name={match.home} goals={home} altair={match.isAltairHome} lead={decided && home > away}/>
                <Side name={match.away} goals={away} altair={match.isAltairAway} lead={decided && away > home}/>
              </span>
              {match.outcome && (
                <span className={`m-mx-outcome m-mx-outcome--${match.outcome}`}>
                  <span aria-hidden="true">{short}</span>
                  <span className="m-sr">{full}</span>
                </span>
              )}
              <span className="m-mx-go" aria-hidden="true">{match.external ? "↗" : "›"}</span>
              {match.external && <span className="m-sr">{copy.newTab}</span>}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

// One heading per day, sticky under the bars while its matches pass; the days around today are named.
function MatchDays({ matches, view, locale, copy, now }) {
  return (
    <div className="m-mx-days">
      {groupMatchesByDay(matches, now).map((group, index) => (
        <section className="m-mx-day" key={`${group.key}-${index}`}>
          <h2 className="m-mx-day-head">
            {group.relative && <><span className="m-mx-day-rel">{copy.days[group.relative]}</span> </>}
            <span className="m-mx-day-date">{group.date ? formatDate(group.date.toISOString(), locale, { weekday:"long", day:"numeric", month:"long" }) : copy.tba}</span>
          </h2>
          <MatchRows matches={group.matches} view={view} locale={locale} copy={copy} first={index === 0}/>
        </section>
      ))}
    </div>
  );
}

// Same wording as Home and the match centre: "Updated …", or "Last verified …" for a stale snapshot.
// The line is always rendered so the footer keeps its height before data arrives.
function Footer({ data, source, copy, locale }) {
  const lang = localeToLangCode(locale);
  const when = data.status === "ready" ? formatLastUpdated(data.updatedAt, lang) : null;
  return (
    <footer className="m-mx-foot">
      <p className={`m-mx-note${data.stale ? " m-mx-note--stale" : ""}`}>
        {when && (
          <>
            {data.stale ? copy.lastVerified : copy.updated} <time dateTime={data.updatedAt}>{when}</time> {formatTimezoneLabel(undefined, lang)}
          </>
        )}
      </p>
      <a className="m-link m-mx-source" href={data.sourceUrl} target="_blank" rel="noopener noreferrer">
        {source.label}<span aria-hidden="true">&nbsp;↗</span>
        <span className="m-sr">{copy.newTab}</span>
      </a>
    </footer>
  );
}

export function MobileMatchesView({ locale, copy, competition, view, data, onCompetition, onView, now }) {
  const matchesCopy = copy.matches;
  // "Today" is read once when the screen opens, so the day names hold still while it is open.
  const [openedAt] = useState(() => Date.now());
  const today = now ?? openedAt;
  const [sheetOpen, setSheetOpen] = useState(false);
  const pickerRef = useRef(null);
  const [mountCompetition] = useState(competition);
  const restoredRef = useRef(null);
  useEffect(() => { readRestored(restoredRef); }, []);
  const current = getCompetition(competition);
  const label = current.label[locale] || current.label.tr;
  const source = matchesCopy.sources[SOURCE_COPY[current.id]];
  const loading = data.status === "loading";
  let body;
  if (loading) body = <p className="m-mx-message" role="status">{source.loading}</p>;
  else if (data.status === "unavailable") body = <p className="m-mx-message" role="status">{source.unavailable}</p>;
  else if (view === "standings" && data.rows.length) body = <Standings rows={data.rows} label={label} copy={matchesCopy} competition={current.id} restoredRef={restoredRef} mountCompetition={mountCompetition}/>;
  else if (view !== "standings" && data.matches.length) body = <MatchDays matches={data.matches} view={view} locale={locale} copy={matchesCopy} now={today}/>;
  else body = <p className="m-mx-message">{matchesCopy.empty[view]}</p>;

  return (
    <main className="m-screen m-matches" id="main-content" tabIndex="-1">
      <h1 className="m-sr">{matchesCopy.title}</h1>
      {/* The competition is the screen's title: wide type in a band of crest light, and it opens the sheet. */}
      <div className="m-mx-head">
        <button
          ref={pickerRef}
          type="button"
          className="m-picker"
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          <span className="m-sr">{matchesCopy.competition}: </span>
          <span className="m-picker-label">{label}</span>
          <span className="m-picker-caret" aria-hidden="true">▾</span>
        </button>
      </div>
      {/* The view switch stays reachable: it sticks under the top bar as one glass band with it. */}
      <div className="m-mx-bar">
        <PillSwitch label={matchesCopy.viewsLabel} options={MATCH_VIEWS.map((id) => ({ id, label:matchesCopy.views[id] }))} value={view} onChange={onView}/>
      </div>
      <section className="m-mx-body" aria-label={`${label} · ${matchesCopy.views[view]}`} aria-busy={loading || undefined}>
        {body}
      </section>
      <Footer data={data} source={source} copy={matchesCopy} locale={locale}/>
      <CompetitionSheet
        open={sheetOpen}
        locale={locale}
        title={matchesCopy.choose}
        current={current.id}
        onSelect={onCompetition}
        onClose={() => setSheetOpen(false)}
        returnFocusRef={pickerRef}
      />
    </main>
  );
}

// The last competition (competitionModel) and view survive a trip to another tab, so the restored scroll
// position lands on the same page the reader left.
const remembered = { view:"standings" };

export function MobileMatches({ locale, hash, matchCenter }) {
  // Each feed starts fetching when its hook mounts, so all of them are read here, as on desktop.
  const vpg = useVpgData();
  const vpgCup = useVpgCupData();
  const nex = useNexData();
  const [competition, setCompetition] = useState(getRememberedCompetition);
  const [view, setView] = useState(() => getMatchesViewFromHash(hash) || remembered.view);
  const [seenHash, setSeenHash] = useState(hash);
  if (hash !== seenHash) {
    setSeenHash(hash);
    const fromHash = getMatchesViewFromHash(hash);
    if (fromHash) setView(fromHash);
  }

  useEffect(() => {
    remembered.view = view;
    if (window.location.hash !== `#${view}`) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${view}`);
    }
  }, [view]);

  const data = useMemo(
    () => selectCompetitionView(competition, view, { vpg, vpgCup, nex, matchCenter:{ data:matchCenter } }, locale),
    [competition, view, vpg, vpgCup, nex, matchCenter, locale],
  );

  const chooseCompetition = (id) => {
    rememberCompetition(id);
    setCompetition(id);
  };

  return (
    <MobileMatchesView
      locale={locale}
      copy={getMobileCopy(locale)}
      competition={competition}
      view={view}
      data={data}
      onCompetition={chooseCompetition}
      onView={setView}
    />
  );
}
