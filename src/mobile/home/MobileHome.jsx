import { useEffect, useMemo, useRef, useState } from "react";
import { getRoutePath, localeToLangCode } from "../../app/routes.js";
import { ALTAIR_TEAM } from "../../data/matchCenter.js";
import { buildVpgHeroMatchCenter } from "../../features/hero/vpgHeroMatchCenter.js";
import { resolveHeroState } from "../../features/hero/heroState.js";
import { useHeroCountdown } from "../../features/hero/useHeroCountdown.js";
import { useVpgData } from "../../hooks/useVpgData.js";
import { formatLastUpdated, formatMatchDate, formatMatchTime, formatTimezoneLabel } from "../../utils/dateTime.js";
import { DEFAULT_COMPETITION, rememberCompetition } from "../matches/competitionModel.js";
import { getMobileCopy } from "../mobileCopy.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";
import { selectLastResult, selectStanding } from "./homeModel.js";

const WEEK_MS = 6 * 24 * 60 * 60 * 1000;
const UNAVAILABLE_STATUSES = new Set(["error", "unavailable"]);

function newTabProps() {
  return { target:"_blank", rel:"noopener noreferrer" };
}

// Inside a week the weekday is enough ("Pazartesi 23:45"); further out the date says which Monday.
function formatKickoff(match, startsAt, remainingMs, lang) {
  const timezone = match.timezone || "Europe/Istanbul";
  const time = formatMatchTime(startsAt, lang, timezone);
  const value = Date.parse(startsAt || "");
  if (!Number.isFinite(value)) return null;
  const soon = !Number.isFinite(remainingMs) || remainingMs < WEEK_MS;
  const day = soon
    ? new Intl.DateTimeFormat(lang === "TR" ? "tr-TR" : "en-GB", { weekday:"long", timeZone:timezone }).format(new Date(value))
    : formatMatchDate(startsAt, lang, timezone);
  return { day, time, zone:formatTimezoneLabel(timezone, lang) };
}

function Teams({ match, versus }) {
  const altairHome = match.homeTeam?.id === ALTAIR_TEAM.id;
  const name = (team, altair) => (
    <span className={altair ? "m-next-team m-next-team--altair" : "m-next-team"} translate={altair ? "no" : undefined}>
      {altair ? ALTAIR_TEAM.name : team?.name}
    </span>
  );
  // "vs" belongs to the away side, so a wrapped line reads "vs Away" instead of leaving "vs" behind.
  return (
    <p className="m-next-teams">
      {name(match.homeTeam, altairHome)}
      <span className="m-next-away">
        <span className="m-next-vs">{versus} </span>
        {name(match.awayTeam, !altairHome)}
      </span>
    </p>
  );
}

function Countdown({ parts, copy }) {
  const units = ["days", "hours", "minutes"];
  return (
    <div className="m-next-count">
      <p className="m-sr">{copy.countdownAnnouncement(parts)}</p>
      <div className="m-next-units" aria-hidden="true">
        {units.map((unit) => (
          <span className="m-next-unit" key={unit}>
            <span className="m-next-value">{String(parts[unit]).padStart(2, "0")}</span>
            <span className="m-next-label">{copy.countdownUnits[unit]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function NextMatch({ hero, status, copy, lang }) {
  const match = hero?.match || null;
  const loading = status === "loading";
  const unavailable = UNAVAILABLE_STATUSES.has(status) || hero?.kind === "unavailable";
  const kickoff = match && !loading ? formatKickoff(match, hero.startsAt || match.startsAt, hero.remainingMs, lang) : null;
  const competition = match?.competition || copy.competition;
  const message = loading
    ? copy.loading
    : unavailable
      ? copy.unavailable
      : status === "season-ended" ? copy.seasonEnded : copy.noUpcoming;

  return (
    <section className="m-next" aria-labelledby="m-next-title" aria-busy={loading || undefined}>
      <h2 className="m-label m-home-head" id="m-next-title">{copy.nextMatch} · <span lang="en">{competition}</span></h2>
      {match && !loading ? (
        <>
          <Teams match={match} versus={copy.versus}/>
          {kickoff && (
            <p className="m-next-when">
              <time dateTime={hero.startsAt || undefined}>{kickoff.day} {kickoff.time}</time> {kickoff.zone}
            </p>
          )}
          {hero.kind === "countdown" && hero.parts ? (
            <Countdown parts={hero.parts} copy={copy}/>
          ) : hero.kind === "broadcast" || hero.kind === "live" ? (
            <p className="m-next-now">{copy.matchTime}</p>
          ) : null}
        </>
      ) : (
        <p className="m-next-message" role="status">{message}</p>
      )}
      <a className="m-btn m-next-watch" href={copy.twitch} {...newTabProps()}>
        {copy.watch}
        <span className="m-sr">{copy.newTab}</span>
      </a>
    </section>
  );
}

function LastResult({ lastResult, status, copy }) {
  const loading = status === "loading";
  const unavailable = UNAVAILABLE_STATUSES.has(status);
  const empty = loading ? copy.rowLoading : unavailable ? copy.rowUnavailable : copy.noResult;
  return (
    <section className="m-home-block" aria-labelledby="m-home-last">
      <h2 className="m-label m-home-head" id="m-home-last">{copy.lastMatch}</h2>
      {lastResult && !loading ? (
        <p className="m-row m-home-row">
          <span className="m-home-name">{lastResult.opponent}</span>
          <span className="m-home-score">
            <span className="m-home-own">{lastResult.score.own}</span>–{lastResult.score.other}
          </span>
          <span className={`m-home-outcome m-home-outcome--${lastResult.outcome.toLowerCase()}`}>
            {copy.outcomes[lastResult.outcome]}
          </span>
        </p>
      ) : (
        <p className="m-row m-home-row m-home-row--empty" role="status">{empty}</p>
      )}
    </section>
  );
}

function League({ standing, status, copy, locale }) {
  const loading = status === "loading";
  const unavailable = UNAVAILABLE_STATUSES.has(status);
  const empty = loading ? copy.rowLoading : unavailable ? copy.rowUnavailable : copy.noStanding;
  const teams = standing && !loading ? ` · ${copy.teams(standing.teams)}` : "";
  return (
    <section className="m-home-block" aria-labelledby="m-home-league">
      <h2 className="m-label m-home-head" id="m-home-league"><span lang="en">{copy.league}</span>{teams}</h2>
      {standing && !loading ? (
        // The values (place and points) are what a reader looks for, so they are the large figures and the
        // team name and unit sit beside them, as in the squad list.
        <p className="m-row m-home-row m-home-row--altair">
          <span className="m-home-rank">{standing.position}<span className="m-sr">.</span></span>
          <span className="m-home-name" translate="no">{ALTAIR_TEAM.name}</span>
          <span className="m-home-points">{standing.points}<span className="m-home-unit"> {copy.pointsShort}</span></span>
        </p>
      ) : (
        <p className="m-row m-home-row m-home-row--empty" role="status">{empty}</p>
      )}
      {/* The row shows Elite B (the VPG feed), so the full table opens on Elite B, not the last competition picked. */}
      <a className="m-link m-home-more" href={`${getRoutePath("matches", locale)}#standings`} onClick={() => rememberCompetition(DEFAULT_COMPETITION)}>
        {copy.fullTable}<span aria-hidden="true">&nbsp;→</span>
      </a>
    </section>
  );
}

// Same wording as the match centre's DataStatus line. The line is always rendered so its height is
// reserved before data arrives; it fills in once there is a timestamp. The time is written short
// ("06 Ara 00:24 TSİ", like the kick-off line) so the line fits on one row at 320px.
function FreshnessNote({ updatedAt, status, copy, lang }) {
  const stale = status === "stale";
  const when = formatLastUpdated(updatedAt, lang);
  return (
    <p className={`m-home-note${stale ? " m-home-note--stale" : ""}`}>
      {when && (
        <>
          {stale ? copy.lastVerified : copy.updated} <time dateTime={updatedAt}>{when}</time> {formatTimezoneLabel(undefined, lang)}
        </>
      )}
    </p>
  );
}

export function MobileHomeView({ locale, copy, hero, lastResult, standing, status, updatedAt = null }) {
  const home = copy.home;
  const lang = localeToLangCode(locale);
  // With nothing scheduled, the last result is the freshest news, so it moves above the empty match block.
  // Loading and unavailable keep the usual order: the data may still arrive, and nothing should jump.
  const resultFirst = hero?.kind === "no-match" && status !== "loading" && !UNAVAILABLE_STATUSES.has(status);
  const last = <LastResult lastResult={lastResult} status={status} copy={home}/>;
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);

  return (
    <main className="m-screen m-home" id="main-content" tabIndex="-1">
      <section className="m-home-intro" aria-labelledby="m-home-motto" ref={heroRef}>
        <img className="m-home-crest" src="/altair-crest-384.webp" alt="" width="384" height="384" decoding="async" fetchPriority="high"/>
        <h1 className="m-home-motto" id="m-home-motto">
          {home.motto.map((line, index) => (
            <span className="m-home-motto-line" key={index}>
              <strong>{line.emphasis}</strong> {line.continuation}{index < home.motto.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>
        <p className="m-home-lede">{home.intro}</p>
        <div className="m-home-actions">
          <a className="m-btn m-btn--outline m-home-join" href={home.discord} {...newTabProps()}>
            {home.join}
            <span className="m-sr">{home.newTab}</span>
          </a>
          <a className="m-link m-home-meet" href={getRoutePath("club", locale)}>
            {home.meet}<span aria-hidden="true">&nbsp;→</span>
          </a>
        </div>
      </section>

      {resultFirst && last}
      <NextMatch hero={hero} status={status} copy={home} lang={lang}/>
      {!resultFirst && last}
      <League standing={standing} status={status} copy={home} locale={locale}/>
      <FreshnessNote updatedAt={updatedAt} status={status} copy={home} lang={lang}/>
    </main>
  );
}

export function MobileHome({ locale }) {
  const { data, loading, failed } = useVpgData();
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const matchCenter = useMemo(
    () => buildVpgHeroMatchCenter({ data, loading, failed, nowMs }),
    [data, loading, failed, nowMs],
  );
  const nextMatch = matchCenter.nextMatch;
  const countdown = useHeroCountdown(nextMatch?.startsAt, { enabled:Boolean(nextMatch) });
  // The state only changes on the minute, like the desktop hero.
  const minuteMs = Number.isFinite(countdown.nowMs) ? Math.floor(countdown.nowMs / 60_000) * 60_000 : nowMs;
  const heroState = useMemo(() => resolveHeroState({ matchCenter, nowMs:minuteMs }), [matchCenter, minuteMs]);
  const hero = { ...heroState, parts:countdown.parts };
  const lastResult = useMemo(() => selectLastResult(data), [data]);
  const standing = useMemo(() => selectStanding(data), [data]);

  return (
    <MobileHomeView
      locale={locale}
      copy={getMobileCopy(locale)}
      hero={hero}
      lastResult={lastResult}
      standing={standing}
      status={matchCenter.meta.status}
      updatedAt={data?.updatedAt || null}
    />
  );
}
