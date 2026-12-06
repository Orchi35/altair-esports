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
import { getPlayerProfileHref, getPositionName, getStandoutStat, getStatBests } from "../../features/squad/leagueRosterModel.js";
import { useVpgRoster } from "../../hooks/useVpgRoster.js";
import { PortraitFigure, PortraitRail, RailSkeleton } from "../shared/Portrait.jsx";
import { dailyHeroImage, portraitPlayers } from "../shared/portraitModel.js";
import { selectForm, selectLastResult, selectStanding } from "./homeModel.js";

const WEEK_MS = 6 * 24 * 60 * 60 * 1000;
const UNAVAILABLE_STATUSES = new Set(["error", "unavailable"]);
const EMPTY_PLAYERS = Object.freeze([]);
const EMPTY_ROSTER = Object.freeze({ players:EMPTY_PLAYERS, loading:false, error:false });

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
  const counting = hero?.kind === "countdown" && hero.parts;
  const now = hero?.kind === "broadcast" || hero?.kind === "live";

  return (
    <section className="m-next" aria-labelledby="m-next-title" aria-busy={loading || undefined}>
      <h2 className="m-label m-home-head" id="m-next-title">{copy.nextMatch} · <span lang="en">{competition}</span></h2>
      {match && !loading ? (
        <>
          <Teams match={match} versus={copy.versus}/>
          {(kickoff || counting || now) && (
            // The kick-off and the time left read as one line: when, a hairline, how long.
            <div className="m-next-row">
              {kickoff && (
                <p className="m-next-when">
                  <time className="m-next-time" dateTime={hero.startsAt || undefined}>{kickoff.time}</time>
                  <span className="m-next-day">{kickoff.day} · {kickoff.zone}</span>
                </p>
              )}
              {counting ? (
                <Countdown parts={hero.parts} copy={copy}/>
              ) : now ? (
                <p className="m-next-now">{copy.matchTime}</p>
              ) : null}
            </div>
          )}
        </>
      ) : (
        <p className="m-next-message" role="status">{message}</p>
      )}
      <a className="m-btn m-next-watch" href={copy.twitch} {...newTabProps()}>
        {copy.watch}<span aria-hidden="true">&nbsp;↗</span>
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
    <section className="m-home-stat" aria-labelledby="m-home-last">
      <h2 className="m-label" id="m-home-last">{copy.lastMatch}</h2>
      {lastResult && !loading ? (
        <>
          <p className="m-figure m-home-figure">
            <span className="m-home-own">{lastResult.score.own}</span>–{lastResult.score.other}
          </p>
          <p className="m-home-sub">
            <span className="m-home-name">{lastResult.opponent}</span>{" "}
            <span className={`m-home-outcome m-home-outcome--${lastResult.outcome.toLowerCase()}`}>
              {copy.outcomes[lastResult.outcome]}
            </span>
          </p>
        </>
      ) : (
        <p className="m-home-sub m-home-sub--empty" role="status">{empty}</p>
      )}
    </section>
  );
}

function League({ standing, status, copy }) {
  const loading = status === "loading";
  const unavailable = UNAVAILABLE_STATUSES.has(status);
  const empty = loading ? copy.rowLoading : unavailable ? copy.rowUnavailable : copy.noStanding;
  return (
    <section className="m-home-stat" aria-labelledby="m-home-league">
      <h2 className="m-label" id="m-home-league">{copy.leaguePosition} · <span lang="en">{copy.league}</span></h2>
      {standing && !loading ? (
        <>
          {/* The place is what a reader looks for, so it is the big figure, in ALTAIR's blue. */}
          <p className="m-figure m-home-figure m-home-rank">{standing.position}.</p>
          <p className="m-home-sub">{copy.points(standing.points)} · {copy.teams(standing.teams)}</p>
        </>
      ) : (
        <p className="m-home-sub m-home-sub--empty" role="status">{empty}</p>
      )}
    </section>
  );
}

// The last five results as the desktop shows them: letters for the eye, a sentence in words for screen readers.
function Form({ form, copy }) {
  if (!form.length) return null;
  const words = form.map((item) => copy.outcomes[item]).join(", ");
  return (
    <p className="m-home-form">
      <span className="m-label m-home-form-title" aria-hidden="true">{copy.formTitle}</span>
      <span className="m-sr">{`${copy.formTitle}, ${copy.formOrder}: ${words}`}</span>
      <span className="m-form-letters" aria-hidden="true">
        {form.map((item, index) => (
          <span className={`m-form-letter m-form-letter--${item.toLowerCase()}`} key={index}>{copy.outcomes[item].charAt(0)}</span>
        ))}
      </span>
    </p>
  );
}

function Status({ lastResult, standing, form, status, copy, locale }) {
  return (
    <div className="m-home-status">
      <div className="m-home-stats">
        <LastResult lastResult={lastResult} status={status} copy={copy}/>
        <League standing={standing} status={status} copy={copy}/>
      </div>
      <Form form={form} copy={copy}/>
      {/* The row shows Elite B (the VPG feed), so the full table opens on Elite B, not the last competition picked. */}
      <a className="m-link m-home-more" href={`${getRoutePath("matches", locale)}#standings`} onClick={() => rememberCompetition(DEFAULT_COMPETITION)}>
        {copy.fullTable}<span aria-hidden="true">&nbsp;→</span>
      </a>
    </div>
  );
}

// The day's player, full bleed under the clear bar. The caption names them once the roster confirms who it is;
// its space is kept either way, so nothing moves when it fills in.
function Hero({ heroImage, heroPlayer, bests, locale, copy, heroRef }) {
  const home = copy.home;
  const href = heroPlayer ? getPlayerProfileHref(heroPlayer, "vpg", locale) : null;
  const standout = heroPlayer ? getStandoutStat(heroPlayer, bests) : null;
  const shown = standout && Number.isFinite(heroPlayer[standout.stat]) ? standout.value : null;
  const intro = String(home.intro || "").split(/(?<=\.)\s/)[0];
  return (
    <section className="m-hero m-home-hero" aria-labelledby="m-home-motto" ref={heroRef}>
      {heroImage && (
        <img
          className="m-hero-img"
          src={heroImage.src}
          alt=""
          width="720"
          height="900"
          decoding="async"
          fetchPriority="high"
          style={{ objectPosition:heroImage.objectPosition || "50% 0%" }}
        />
      )}
      <p className="m-hero-caption">
        {heroPlayer && href && (
          <a className="m-hero-caption-link" href={href}>
            <span className="m-hero-caption-name" translate="no">{heroPlayer.name}</span>
            <span className="m-hero-caption-meta">
              {getPositionName(heroPlayer.position, locale) || copy.squad.noPosition}
              {shown !== null && <> · {shown} {copy.squad.stats[standout.stat]}</>}
            </span>
          </a>
        )}
      </p>
      <div className="m-hero-copy">
        <h1 className="m-motto m-home-motto" id="m-home-motto">
          {home.motto.map((line, index) => (
            <span key={index}>
              <strong>{line.emphasis}</strong> {line.continuation}{index < home.motto.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>
        <p className="m-home-lede">{intro}</p>
        <div className="m-home-actions">
          <a className="m-btn m-home-join" href={home.discord} {...newTabProps()}>
            {home.join}<span aria-hidden="true">&nbsp;↗</span>
            <span className="m-sr">{home.newTab}</span>
          </a>
          <a className="m-link m-home-meet" href={getRoutePath("club", locale)}>
            {home.meet}<span aria-hidden="true">&nbsp;→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

// The squad as portraits, in squad order. Loading keeps the rail's height with silhouettes; a failed roster
// leaves only the link to the full squad.
function SquadRail({ roster, bests, locale, copy }) {
  const home = copy.home;
  const players = roster.error ? [] : portraitPlayers(roster.players, "vpg", locale);
  return (
    <section className="m-home-squad" aria-labelledby="m-home-squad">
      <div className="m-home-squad-head">
        <h2 className="m-section-title" id="m-home-squad">{home.squadTitle}</h2>
        <a className="m-link" href={getRoutePath("squad", locale)}>{home.squadAll}<span aria-hidden="true">&nbsp;→</span></a>
      </div>
      {roster.loading ? (
        <RailSkeleton size="rail"/>
      ) : players.length > 0 ? (
        <PortraitRail labelledBy="m-home-squad">
          {players.map((player) => (
            <PortraitFigure key={player.id} player={player} league="vpg" locale={locale} copy={copy.squad} bests={bests} size="rail"/>
          ))}
        </PortraitRail>
      ) : null}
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

export function MobileHomeView({
  locale,
  copy,
  hero,
  lastResult,
  standing,
  status,
  updatedAt = null,
  heroImage = null,
  form = [],
  roster = EMPTY_ROSTER,
}) {
  const home = copy.home;
  const lang = localeToLangCode(locale);
  // With nothing scheduled, the last result is the freshest news, so it moves above the empty match block.
  // Loading and unavailable keep the usual order: the data may still arrive, and nothing should jump.
  const resultFirst = hero?.kind === "no-match" && status !== "loading" && !UNAVAILABLE_STATUSES.has(status);
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);
  const players = roster.players || EMPTY_PLAYERS;
  const bests = useMemo(() => getStatBests(players), [players]);
  const heroPlayer = heroImage ? players.find((player) => String(player.id) === String(heroImage.id)) || null : null;
  const statusBlock = <Status lastResult={lastResult} standing={standing} form={form} status={status} copy={home} locale={locale}/>;

  return (
    <main className="m-screen m-home m-screen--hero" id="main-content" tabIndex="-1">
      <Hero heroImage={heroImage} heroPlayer={heroPlayer} bests={bests} locale={locale} copy={copy} heroRef={heroRef}/>
      <div className="m-home-body">
        {resultFirst && statusBlock}
        <NextMatch hero={hero} status={status} copy={home} lang={lang}/>
        {!resultFirst && statusBlock}
        <SquadRail roster={roster} bests={bests} locale={locale} copy={copy}/>
        <FreshnessNote updatedAt={updatedAt} status={status} copy={home} lang={lang}/>
      </div>
    </main>
  );
}

export function MobileHome({ locale }) {
  const { data, loading, failed } = useVpgData();
  const rosterState = useVpgRoster();
  // The day's portrait is known before any data, so it is picked once per visit and painted first.
  const [heroImage] = useState(() => dailyHeroImage(Date.now()));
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
  const form = useMemo(() => selectForm(data), [data]);
  const rosterPlayers = rosterState.data?.players;
  const roster = useMemo(() => ({
    players:rosterPlayers || EMPTY_PLAYERS,
    loading:Boolean(rosterState.loading) && !rosterPlayers,
    error:Boolean(rosterState.error) && !rosterPlayers,
  }), [rosterPlayers, rosterState.loading, rosterState.error]);

  return (
    <MobileHomeView
      locale={locale}
      copy={getMobileCopy(locale)}
      hero={hero}
      lastResult={lastResult}
      standing={standing}
      status={matchCenter.meta.status}
      updatedAt={data?.updatedAt || null}
      heroImage={heroImage}
      form={form}
      roster={roster}
    />
  );
}
