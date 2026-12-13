import WinterEffects from "../../features/hero/WinterEffects";
import { isWinterTheme } from "../../utils/winterTheme.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { getRoutePath, localeToLangCode } from "../../app/routes.js";
import { ALTAIR_TEAM } from "../../data/matchCenter.js";
import { buildVpgHeroMatchCenter } from "../../features/hero/vpgHeroMatchCenter.js";
import { resolveHeroState } from "../../features/hero/heroState.js";
import { useHeroCountdown } from "../../features/hero/useHeroCountdown.js";
import { useNexData } from "../../hooks/useNexData.js";
import { useVpgData } from "../../hooks/useVpgData.js";
import { formatLastUpdated, formatMatchDate, formatMatchTime, formatTimezoneLabel } from "../../utils/dateTime.js";
import { DEFAULT_COMPETITION, rememberCompetition } from "../matches/competitionModel.js";
import { getMobileCopy } from "../mobileCopy.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";
import { selectForm, selectLastResult, selectStanding } from "./homeModel.js";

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

function Badge({ team, altair }) {
  const [failed, setFailed] = useState(false);
  if (altair) {
    return <span className="m-vs-badge m-vs-badge--crest"><img src="/altair-brand-logo-240.webp" alt="" width="240" height="240" decoding="async" loading="lazy"/></span>;
  }
  if (team?.logo && !failed) {
    return <span className="m-vs-badge"><img onError={() => setFailed(true)} src={team.logo} alt="" width="96" height="96" decoding="async" loading="lazy"/></span>;
  }
  return null;
}

function Side({ team, altair, away, versus }) {
  return (
    <p className={altair ? "m-vs-side m-vs-side--altair" : "m-vs-side"}>
      <Badge key={team?.logo} team={team} altair={altair}/>
      <span className={altair ? "m-vs-name m-next-team m-next-team--altair" : "m-vs-name m-next-team"} translate={altair ? "no" : undefined}>
        {away && <span className="m-sr">{versus} </span>}
        {altair ? ALTAIR_TEAM.name : team?.name}
      </span>
    </p>
  );
}

// The match as a face-off: home on the left, away on the right, the kick-off between them.
function FaceOff({ match, kickoff, startsAt, versus }) {
  const altairHome = match.homeTeam?.id === ALTAIR_TEAM.id;
  return (
    <div className="m-vs">
      <Side team={match.homeTeam} altair={altairHome} versus={versus}/>
      <p className="m-vs-mid">
        {kickoff ? (
          <>
            <time className="m-next-time" dateTime={startsAt || undefined}>{kickoff.time}</time>
            <span className="m-next-day">{kickoff.day}</span>
            <span className="m-next-zone">{kickoff.zone}</span>
          </>
        ) : (
          <span className="m-vs-word" aria-hidden="true">{versus}</span>
        )}
      </p>
      <Side team={match.awayTeam} altair={!altairHome} away versus={versus}/>
    </div>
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
          <FaceOff match={match} kickoff={kickoff} startsAt={hero.startsAt || match.startsAt} versus={copy.versus}/>
          {counting ? (
            <Countdown parts={hero.parts} copy={copy}/>
          ) : now ? (
            <p className="m-next-now">{copy.matchTime}</p>
          ) : null}
        </>
      ) : (
        <p className="m-next-message" role="status">{message}</p>
      )}
      <a className="m-btn m-btn--outline m-next-watch" href={copy.twitch} {...newTabProps()}>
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
      <h2 className="m-label m-home-stat-label" id="m-home-last">{copy.lastMatch}</h2>
      {lastResult && !loading ? (
        <>
          <p className="m-figure m-home-figure">
            <span className="m-home-own">{lastResult.score.own}</span>–{lastResult.score.other}
          </p>
          <p className="m-home-sub">
            <span className="m-home-name">{lastResult.opponent}</span>{" · "}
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

function League({ standing, status, copy, nex = false }) {
  const loading = status === "loading";
  const unavailable = UNAVAILABLE_STATUSES.has(status);
  const empty = loading ? copy.rowLoading : unavailable ? copy.rowUnavailable : copy.noStanding;
  return (
    <section className="m-home-stat" aria-labelledby={nex ? "m-home-nex" : "m-home-league"}>
      <h2 className="m-label m-home-stat-label" id={nex ? "m-home-nex" : "m-home-league"}>{nex ? "Nex Leagues" : "Elite B"}</h2>
      {standing && !loading ? (
        <>
          {/* The place is what a reader looks for, so it is the big figure, in ALTAIR's blue. */}
          <p className="m-figure m-home-figure m-home-rank">{standing.position}.</p>
          <p className="m-home-sub">{copy.points(standing.points)}</p>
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
          <span className={`m-form-letter m-form-letter--${item.toLowerCase()}${index === form.length - 1 ? " m-form-letter--newest" : ""}`} key={index} style={{ "--m-form-age":form.length - 1 - index }}>{copy.outcomes[item].charAt(0)}</span>
        ))}
      </span>
    </p>
  );
}

function Status({ lastResult, standing, nexStanding, nexStatus, form, status, copy, locale }) {
  return (
    <div className="m-home-status">

      <div className="m-home-band">
        <div className="m-home-stats">
          <League standing={standing} status={status} copy={copy}/>
          <League nex standing={nexStanding} status={nexStatus} copy={copy}/>
        </div>
        <LastResult lastResult={lastResult} status={status} copy={copy}/>
        <Form form={form} copy={copy}/>
      </div>
      {/* The standings link explicitly names Elite B. */}
      <a className="m-link m-home-more" href={`${getRoutePath("matches", locale)}#standings`} onClick={() => rememberCompetition(DEFAULT_COMPETITION)}>
        {copy.leagueTable}<span aria-hidden="true">&nbsp;→</span>
      </a>
    </div>
  );
}

// The club's cover: the current crest in the desktop's ray light, the motto under it and the two ways in.
// No player is singled out here; the squad has its own tab.
function Hero({ locale, copy, heroRef }) {
  const home = copy.home;
  const intro = String(home.intro || "");
  const cut = intro.indexOf(". ");
  const lede = cut > 0 ? intro.slice(0, cut + 1) : intro;
  return (
    <section className="m-hero m-home-hero" aria-labelledby="m-home-motto">
      {isWinterTheme() ? (
        <div className="m-winter-art">
          <img className="m-home-crest" src="/club-flag-winter.webp" alt="" fetchPriority="high" ref={heroRef}/>
          <WinterEffects compact/>
        </div>
      ) : (
      <div className="m-home-art">
        <span className="m-backlight" aria-hidden="true">
          <span className="m-backlight-haze"/>
          <span className="m-backlight-rays"/>
          <span className="m-backlight-bloom"/>
          <span className="m-backlight-core"/>
          <span className="m-backlight-floor"/>
        </span>
        <img
          className="m-home-crest"
          src="/altair-brand-logo-480.webp"
          srcSet="/altair-brand-logo-240.webp 240w, /altair-brand-logo-480.webp 480w"
          sizes="(min-width:768px) 260px, 58vw"
          alt=""
          width="480"
          height="480"
          decoding="async"
          fetchPriority="high"
          ref={heroRef}
        />
      </div>
      )}
      <div className="m-hero-copy">
        <h1 className="m-motto m-home-motto" id="m-home-motto">
          {home.motto.map((line, index) => (
            <span key={index}>
              <strong>{line.emphasis}</strong> {line.continuation}{index < home.motto.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>
        <p className="m-home-lede">{lede}</p>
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

export function MobileHomeView({ locale, copy, hero, lastResult, standing, nexStanding, nexStatus, status, nextStatus = status, updatedAt = null, form = [] }) {
  const home = copy.home;
  const lang = localeToLangCode(locale);
  // With nothing scheduled, the last result is the freshest news, so it moves above the empty match block.
  // Loading and unavailable keep the usual order: the data may still arrive, and nothing should jump.
  const resultFirst = hero?.kind === "no-match" && nextStatus !== "loading" && !UNAVAILABLE_STATUSES.has(nextStatus);
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);
  const statusBlock = <Status nexStanding={nexStanding} nexStatus={nexStatus} lastResult={lastResult} standing={standing} form={form} status={status} copy={home} locale={locale}/>;

  return (
    <main className="m-screen m-home m-screen--hero" id="main-content" tabIndex="-1">
      <Hero locale={locale} copy={copy} heroRef={heroRef}/>
      <div className="m-home-body">
        {resultFirst && statusBlock}
        <NextMatch hero={hero} status={nextStatus} copy={home} lang={lang}/>
        {!resultFirst && statusBlock}
        <FreshnessNote updatedAt={updatedAt} status={status} copy={home} lang={lang}/>
      </div>
    </main>
  );
}

export function MobileHome({ locale }) {
  const { data, loading, failed } = useVpgData();
  const nex = useNexData();
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const matchCenter = useMemo(
    () => buildVpgHeroMatchCenter({ nex, data, loading, failed, nowMs }),
    [nex, data, loading, failed, nowMs],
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

  return (
    <MobileHomeView
      locale={locale}
      copy={getMobileCopy(locale)}
      hero={hero}
      lastResult={lastResult}
      standing={standing}
      nexStanding={nex.data?.standings?.find(row => row.slug === "ALT")}
      nexStatus={nex.data?.status || (nex.loading ? "loading" : "error")}
      nextStatus={matchCenter.meta.status}
      status={data?.status || (loading ? "loading" : failed ? "error" : "empty")}
      updatedAt={data?.updatedAt || null}
      form={form}
    />
  );
}
