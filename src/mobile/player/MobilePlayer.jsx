import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getRoutePath } from "../../app/routes.js";
import { getLeaguePlayerImage, portraitSrcSet } from "../../features/squad/leaguePlayerImages.js";
import { getPositionName } from "../../features/squad/leagueRosterModel.js";
import { countryName, groupAccounts } from "../../features/squad/playerFacts.js";
import { useVpgCupData } from "../../hooks/useVpgCupData.js";
import { useVpgData } from "../../hooks/useVpgData.js";
import { getMobileCopy } from "../mobileCopy.js";
import { PillSwitch } from "../shared/PillSwitch.jsx";
import { initials } from "../shared/portraitModel.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";
import { fromAltairSide, perMatch, ratingForm, vpgMatchRows } from "./playerModel.js";

const LEAGUES = ["vpg", "nex"];
const MATCHES_SHOWN = 10;
const SILHOUETTE = "/builder/player-silhouette-192.webp";
const TIMEZONE = "Europe/Istanbul";

const intl = (locale) => (locale === "tr" ? "tr-TR" : "en-GB");
const present = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
function formatNumber(value, locale) {
  return present(value) ? new Intl.NumberFormat(intl(locale), { maximumFractionDigits:2 }).format(Number(value)) : "—";
}
// A match rating always shows one decimal, so a column of ratings reads alike: 6 is "6,0".
function formatRating(value, locale) {
  return present(value) ? new Intl.NumberFormat(intl(locale), { minimumFractionDigits:1, maximumFractionDigits:1 }).format(Number(value)) : "—";
}
function formatDay(value, locale, options = { day:"numeric", month:"short" }) {
  const date = new Date(value || "");
  return value && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat(intl(locale), { timeZone:TIMEZONE, ...options }).format(date) : null;
}

// Each name gets its own size: the display size when it fits, and when a word is wider than the line (a long one-word
// handle), the size scaled down by exactly that much, so the name stays whole on its line. Names with spaces still wrap
// between words. Measured again when the web font arrives and when the line's width changes.
function fitName(element) {
  element.style.fontSize = "";
  const room = element.clientWidth;
  const wide = element.scrollWidth;
  if (room > 0 && wide > room + 1) {
    const size = parseFloat(getComputedStyle(element).fontSize);
    element.style.fontSize = `${Math.floor((size * room / wide) * 2) / 2}px`;
  }
}

function useFitName(ref, text) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let live = true;
    const fit = () => { if (live) fitName(element); };
    fit();
    document.fonts?.ready?.then(fit);
    let width = element.parentElement?.clientWidth;
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      const next = element.parentElement?.clientWidth;
      if (next !== width) { width = next; fit(); }
    }) : null;
    if (element.parentElement) observer?.observe(element.parentElement);
    return () => { live = false; observer?.disconnect(); };
  }, [ref, text]);
}

// The portrait full bleed under the clear bar, the name large over its foot; Builder's silhouette when there is no art.
function Hero({ id, player, locale, copy, heroRef }) {
  const image = getLeaguePlayerImage("vpg", id);
  const position = player?.position ? String(player.position).toUpperCase() : null;
  const positionName = getPositionName(position, locale);
  const meta = [
    player?.fullName && player.fullName !== player.name ? player.fullName : null,
    countryName(player?.nationality, locale),
  ].filter(Boolean);
  const nameRef = useRef(null);
  useFitName(nameRef, player?.name || copy.loadingTitle);
  return (
    <section className="m-hero m-pp-hero" aria-labelledby="m-pp-name">
      {image?.src ? (
        <img
          className="m-hero-img m-pp-img"
          src={image.src}
          srcSet={portraitSrcSet(image.src)}
          sizes="100vw"
          alt=""
          width="720"
          height="900"
          decoding="async"
          fetchPriority="high"
          style={{ objectPosition:image.objectPosition || "50% 0%" }}
        />
      ) : (
        <span className="m-pp-ghost" aria-hidden="true">
          <img src={SILHOUETTE} alt="" width="192" height="192" decoding="async"/>
          {player?.name && <span className="m-pp-initials">{initials(player.name)}</span>}
        </span>
      )}
      <div className="m-hero-copy">
        {/* What the bar watches: the art above the name, so the bar turns solid as the name reaches it. */}
        <span className="m-pp-art-edge" ref={heroRef} aria-hidden="true"/>
        {position && <p className="m-pp-role"><abbr title={positionName || undefined}>{position}</abbr> {positionName && <span>{positionName}</span>}</p>}
        {player
          ? <h1 className="m-pp-name" id="m-pp-name" translate="no" ref={nameRef}>{player.name}</h1>
          : <h1 className="m-pp-name" id="m-pp-name" ref={nameRef}>{copy.loadingTitle}</h1>}
        {meta.length > 0 && <p className="m-pp-meta">{meta.join(" · ")}</p>}
      </div>
    </section>
  );
}

// The average rating as a ring out of ten, beside appearances, goals and assists.
function Season({ rating, apps, goals, assists, note, locale, copy }) {
  const ring = present(rating) ? Math.round(Math.min(10, Math.max(0, Number(rating))) * 100) / 10 : 0;
  const figures = [[copy.figures.apps, apps], [copy.figures.goals, goals], [copy.figures.assists, assists]];
  return (
    <section className="m-pp-section m-pp-season" aria-labelledby="m-pp-season">
      <h2 className="m-pp-h" id="m-pp-season">{copy.seasonTitle}</h2>
      <div className="m-pp-score">
        <div className="m-pp-ring" style={{ "--m-ring":ring }}>
          <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
            <circle className="m-pp-ring-track" cx="60" cy="60" r="52" pathLength="100"/>
            <circle className="m-pp-ring-arc" cx="60" cy="60" r="52" pathLength="100"/>
          </svg>
          <p className="m-pp-ring-copy">
            <strong className="m-pp-ring-value m-figure">{formatNumber(rating, locale)}</strong>
            <span>{copy.rating}</span>
            <span className="m-sr"> {copy.ratingOutOf}</span>
          </p>
        </div>
        <dl className="m-pp-figures">
          {figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="m-figure">{formatNumber(value, locale)}</dd></div>)}
        </dl>
      </div>
      {note && <p className="m-pp-note">{note}</p>}
    </section>
  );
}

// The last ten ratings as bars, oldest at the left, each in its result's colour; a match without a rating is a stub.
function Form({ rows, locale, copy, outcomes }) {
  const form = ratingForm(rows);
  if (!form.some((item) => item.rating !== null)) return null;
  return (
    <section className="m-pp-section m-pp-form" aria-labelledby="m-pp-form">
      <h2 className="m-pp-h" id="m-pp-form">{copy.formTitle}</h2>
      <p className="m-pp-note">{copy.formCaption(form.length)}</p>
      <ol className="m-pp-form-bars">
        {form.map((item) => {
          const rated = item.rating !== null;
          const className = `m-pp-form-bar m-pp-form-bar--${item.outcome || "plain"}${rated ? "" : " m-pp-form-bar--none"}`;
          const said = [formatDay(item.startsAt, locale), item.opponent, item.outcome ? outcomes[item.outcome][1] : null].filter(Boolean).join(" · ");
          return (
            <li className={className} style={rated ? { "--m-rating":Math.round(Math.min(10, item.rating) * 10) / 100 } : undefined} key={item.id}>
              {said && <span className="m-sr">{said}: </span>}
              <span className="m-pp-form-value">{rated ? formatRating(item.rating, locale) : <><span aria-hidden="true">–</span><span className="m-sr">{copy.noRating}</span></>}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// Every other total, with its per-match figure where one means something; zeros step back.
function Ledger({ stats, apps, locale, copy }) {
  return (
    <section className="m-pp-section" aria-labelledby="m-pp-detail">
      <h2 className="m-pp-h" id="m-pp-detail">{copy.detailTitle}</h2>
      <dl className="m-pp-ledger">
        {stats.map(([label, value, average]) => {
          const zero = present(value) && Number(value) === 0;
          const each = average && present(value) && Number(value) > 0 ? perMatch(value, apps) : null;
          return (
            <div className="m-pp-stat" key={label}>
              <dt>{label}</dt>
              <dd className={zero ? "is-zero" : undefined}><strong>{formatNumber(value, locale)}</strong>{each !== null && <span>{copy.perMatch(formatNumber(each, locale))}</span>}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

// One match: the opponent with the day under it, ALTAIR's score, what the player did, and the rating.
function MatchRow({ row, href, external, sub, copy, outcomes, locale }) {
  const did = [row.goals > 0 ? copy.contribution.goals(row.goals) : null, row.assists > 0 ? copy.contribution.assists(row.assists) : null].filter(Boolean);
  const content = (
    <>
      <span className="m-pp-match-main">
        <span className="m-pp-match-opp" translate="no">{row.opponent || `${copy.unknownMatch} #${row.id}`}</span>
        {sub && <span className="m-pp-match-sub">{sub}</span>}
      </span>
      {row.score && (
        <span className="m-pp-match-score">
          {row.score.own}–{row.score.other}
          {row.outcome && <span className="m-sr"> {outcomes[row.outcome][1]}</span>}
        </span>
      )}
      {did.length > 0 && <span className="m-pp-match-did">{did.join(" · ")}</span>}
      {row.rating !== undefined && (
        <span className={`m-pp-match-rating${row.rating === null ? " is-none" : ""}`}><span className="m-sr">{copy.ratingLabel}: </span>{row.rating === null ? "–" : formatRating(row.rating, locale)}</span>
      )}
      {external && <span className="m-sr">{copy.newTab}</span>}
    </>
  );
  return (
    <li className={`m-pp-match${row.outcome ? ` m-pp-match--${row.outcome}` : ""}`}>
      {href
        ? <a className="m-pp-match-link" href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{content}</a>
        : <div className="m-pp-match-link">{content}</div>}
    </li>
  );
}

function Note({ children }) {
  return <p className="m-pp-state" role="status">{children}</p>;
}

function VpgPanel({ data, rows, locale, copy, outcomes }) {
  const [all, setAll] = useState(false);
  const player = data.player;
  const totals = player.totals || {};
  const tr = locale === "tr";
  const shown = all ? rows : rows.slice(0, MATCHES_SHOWN);
  const facts = [
    [copy.country, countryName(player.nationality, locale)],
    [copy.joined, formatDay(player.joinedAt, locale, { dateStyle:"medium" })],
    ...groupAccounts(player.accounts, tr).map(([label, value]) => [label, value, true]),
  ].filter(([, value]) => value);
  const bio = /[\p{L}\p{N}]/u.test(player.bio || "") ? player.bio : null;
  return (
    <>
      {data.status === "stale" && <Note>{copy.stale}</Note>}
      {data.partial && <Note>{copy.partial}</Note>}
      <Season rating={player.averageRating} apps={player.apps} goals={player.goals} assists={player.assists} note={data.season ? copy.vpgSeason(data.season) : null} locale={locale} copy={copy}/>
      <Form rows={rows} locale={locale} copy={copy} outcomes={outcomes}/>
      <Ledger
        apps={player.apps}
        locale={locale}
        copy={copy}
        stats={[
          [copy.stats.shots, totals.shots, true],
          [copy.stats.passes, totals.passes_made, true],
          [copy.stats.tackles, totals.tackles_made, true],
          [copy.stats.saves, totals.saves, true],
          [copy.stats.cleanSheets, totals.clean_sheet],
          [copy.stats.yellow, totals.yellow_card],
          [copy.stats.red, totals.red_card],
        ]}
      />
      <section className="m-pp-section" aria-labelledby="m-pp-matches">
        <h2 className="m-pp-h" id="m-pp-matches">{copy.matchesTitle}</h2>
        {rows.length > 0 && <p className="m-pp-note">{copy.matchesCount(rows.length)}</p>}
        {rows.length ? (
          <>
            <ol className="m-pp-matches">
              {shown.map((row) => (
                <MatchRow
                  key={row.id}
                  row={row}
                  href={row.startsAt ? getRoutePath("match-detail", locale, `match-vpg-${row.id}`) : null}
                  sub={[formatDay(row.startsAt, locale), row.position].filter(Boolean).join(" · ")}
                  copy={copy}
                  outcomes={outcomes}
                  locale={locale}
                />
              ))}
            </ol>
            {rows.length > MATCHES_SHOWN && (
              <button type="button" className="m-btn m-btn--outline m-pp-more" aria-expanded={all} onClick={() => setAll((value) => !value)}>
                {all ? copy.showLess : copy.showAll(rows.length)}
              </button>
            )}
          </>
        ) : <Note>{copy.noMatches}</Note>}
      </section>
      {(facts.length > 0 || bio) && (
        <section className="m-pp-section" aria-labelledby="m-pp-about">
          <h2 className="m-pp-h" id="m-pp-about">{copy.aboutTitle}</h2>
          {bio && <p className="m-pp-bio">{bio}</p>}
          {facts.length > 0 && (
            <dl className="m-pp-facts">
              {facts.map(([label, value, handle]) => <div key={label}><dt>{label}</dt><dd translate={handle ? "no" : undefined}>{value}</dd></div>)}
            </dl>
          )}
        </section>
      )}
    </>
  );
}

function NexPanel({ feed, locale, copy, outcomes }) {
  const nex = copy.nex;
  const { data, failed, retry } = feed;
  const player = data?.player;
  if (!data && !failed) return <Note>{nex.loading}</Note>;
  if (!player) {
    const message = data?.status === "unlinked" ? nex.unlinked : data?.status === "not-in-roster" ? nex.notInRoster : nex.unavailable;
    return (
      <>
        <Note>{message}</Note>
        {failed && <button type="button" className="m-btn m-btn--outline" onClick={retry}>{copy.retry}</button>}
      </>
    );
  }
  const anyMissing = [player.apps, player.goals, player.assists, player.averageRating, player.passes, player.tackles, player.manOfMatch].some((value) => !present(value));
  return (
    <>
      {failed && <Note>{nex.staleFailed}</Note>}
      {!failed && data.status === "stale" && <Note>{nex.stale}</Note>}
      <p className="m-pp-account">
        <span>{nex.account} <strong translate="no">{player.name}</strong>{player.handle && player.handle !== player.name && <> (<span translate="no">{player.handle}</span>)</>}</span>
        <a className="m-link" href={player.sourceUrl} target="_blank" rel="noopener noreferrer">{nex.profile}<span aria-hidden="true">&nbsp;↗</span><span className="m-sr">{copy.newTab}</span></a>
      </p>
      <Season rating={player.averageRating} apps={player.apps} goals={player.goals} assists={player.assists} note={data.season ? copy.nexSeason(data.season) : null} locale={locale} copy={copy}/>
      <Ledger
        apps={player.apps}
        locale={locale}
        copy={copy}
        stats={[[copy.stats.nexPasses, player.passes, true], [copy.stats.nexTackles, player.tackles, true], [copy.stats.motm, player.manOfMatch]]}
      />
      {(anyMissing || player.partialStats) && <p className="m-pp-footnote">{anyMissing ? nex.missing : ""}{player.partialStats ? nex.partial : ""}</p>}
      <section className="m-pp-section" aria-labelledby="m-pp-nex-matches">
        <h2 className="m-pp-h" id="m-pp-nex-matches">{nex.matchesTitle}</h2>
        {!player.matchesAvailable ? <Note>{nex.matchesUnverified}</Note> : player.matches?.length ? (
          <ol className="m-pp-matches">
            {player.matches.map((match) => (
              <MatchRow
                key={match.id}
                row={{ id:match.id, ...fromAltairSide(match), goals:0, assists:0 }}
                href={match.sourceUrl}
                external
                sub={[copy.matchday(match.round), formatDay(match.startsAt, locale)].filter(Boolean).join(" · ")}
                copy={copy}
                outcomes={outcomes}
                locale={locale}
              />
            ))}
          </ol>
        ) : <Note>{nex.noMatches}</Note>}
        <p className="m-pp-footnote">{nex.matchesNote}</p>
      </section>
    </>
  );
}

export function MobilePlayerView({ locale, copy, id, league, onLeague, vpg, nex, known }) {
  const player = copy.player;
  const heroRef = useRef(null);
  useHeroOverlay(heroRef);
  const data = vpg.data;
  const rows = useMemo(() => (data?.player ? vpgMatchRows(data.player.matches, known) : []), [data, known]);
  const outcomes = copy.matches.outcomes;
  let body;
  if (!data) {
    body = vpg.error === "not-found" ? <Note>{player.notFound}</Note>
      : vpg.error ? <><Note>{player.unavailable}</Note><button type="button" className="m-btn m-btn--outline" onClick={vpg.retry}>{player.retry}</button></>
        : <Note>{player.loading}</Note>;
  } else if (league === "nex") {
    body = <NexPanel feed={nex} locale={locale} copy={player} outcomes={outcomes}/>;
  } else {
    body = <VpgPanel data={data} rows={rows} locale={locale} copy={player} outcomes={outcomes}/>;
  }
  return (
    <main className="m-screen m-screen--hero m-player" id="main-content" tabIndex="-1">
      <Hero id={id} player={data?.player} locale={locale} copy={player} heroRef={heroRef}/>
      {data && (
        <div className="m-pp-bar">
          <PillSwitch label={player.leagueLabel} options={LEAGUES.map((value) => ({ id:value, label:player.leagues[value] }))} value={league} onChange={onLeague}/>
        </div>
      )}
      <div className="m-pp-body" aria-busy={!data && !vpg.error ? true : undefined}>{body}</div>
    </main>
  );
}

// A JSON feed with a 20 s timeout; it loads once enabled and again on retry. A failed reload keeps the last data.
function useJsonFeed(url, enabled = true) {
  const [state, setState] = useState({ data:null, error:null });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    fetch(url, { signal:controller.signal, cache:"no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 404 ? "not-found" : "unavailable");
        return response.json();
      })
      .then((data) => setState({ data, error:null }))
      .catch((cause) => {
        if (!controller.signal.aborted || cause?.name !== "AbortError") setState((last) => ({ data:last.data, error:cause?.message === "not-found" ? "not-found" : "unavailable" }));
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, enabled, revision]);
  return { ...state, retry:() => setRevision((value) => value + 1) };
}

const leagueFromHash = () => (typeof window !== "undefined" && window.location.hash === "#nex" ? "nex" : "vpg");

export function MobilePlayer({ locale, id }) {
  const [league, setLeague] = useState(leagueFromHash);
  useEffect(() => {
    const update = () => setLeague(leagueFromHash());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const choose = (value) => {
    setLeague(value);
    window.history.replaceState(window.history.state, "", `#${value}`);
  };
  const vpgFeed = useJsonFeed(`/api/vpg-player?id=${id}`);
  const vpgData = vpgFeed.data?.player ? vpgFeed.data : null;
  const vpg = { data:vpgData, error:vpgFeed.error || (vpgFeed.data && !vpgFeed.data.player ? "unavailable" : null), retry:vpgFeed.retry };
  // Nex loads the first time its league is shown, and stays loaded.
  const [nexWanted, setNexWanted] = useState(league === "nex");
  if (league === "nex" && !nexWanted) setNexWanted(true);
  const nexFeed = useJsonFeed(`/api/nex-player?id=${encodeURIComponent(id)}`, nexWanted);
  const nex = { data:nexFeed.data, failed:Boolean(nexFeed.error), retry:nexFeed.retry };
  const { data:competition } = useVpgData();
  const { data:cup } = useVpgCupData();
  const known = useMemo(
    () => new Map([...(competition?.results || []), ...(cup?.results || [])].map((match) => [match.id, match])),
    [competition, cup],
  );
  return <MobilePlayerView locale={locale} copy={getMobileCopy(locale)} id={id} league={league} onLeague={choose} vpg={vpg} nex={nex} known={known}/>;
}
