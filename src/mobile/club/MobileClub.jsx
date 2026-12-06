import { Suspense, useEffect, useRef } from "react";
import { getRoutePath } from "../../app/routes.js";
import { ClubIdentity, JerseyShowcase } from "../../app/lazyPages.js";
import { getVerifiedHonours } from "../../content/honours/index.js";
import { SITE_LINKS, SOCIAL_CHANNELS } from "../../config/site.js";
import { SocialPlatformIcon } from "../../features/social/SocialPlatformIcon.jsx";
import { getMessages } from "../../i18n/messages.js";
import { trackSocialOpen } from "../../services/analytics/actions.js";
import { LegacyPage } from "../LegacyPage.jsx";
import { CLUB_VIEWS, getClubView } from "../mobileRoutes.js";
import { getMobileCopy } from "../mobileCopy.js";
import { useHeroOverlay } from "../shell/topBarOverlay.js";

const HONOURS_SHOWN = 3;
const HONOURS = getVerifiedHonours();
const CHANNEL_KEY = Object.freeze({ ig:"instagram", tw:"twitch", yt:"youtube", dc:"discord" });
const LANGUAGES = ["tr", "en"];

// A cup: filled in club blue for a title won, drawn in outline for a final reached.
function Cup({ kind }) {
  return (
    <svg className={`m-cl-cup m-cl-cup--${kind}`} viewBox="0 0 16 18" width="16" height="18">
      <path className="m-cl-cup-body" d="M4 1.5h8v4.5a4 4 0 0 1-8 0V1.5Z"/>
      <path className="m-cl-cup-ears" d="M4 3H1.8v1.2A2.8 2.8 0 0 0 4.4 7M12 3h2.2v1.2A2.8 2.8 0 0 1 11.6 7"/>
      <path className="m-cl-cup-body" d="M7 10h2v3H7ZM4.5 14h7v2.5h-7Z"/>
    </svg>
  );
}

// The cabinet as a shelf: one cup per title won, so 10× reads as ten cups; a final is one outline cup.
function Cups({ mark }) {
  const won = Number(String(mark).match(/\d+/)?.[0] || 0);
  return (
    <span className="m-cl-cups" aria-hidden="true">
      {won > 0
        ? Array.from({ length:won }, (_, index) => <Cup kind="won" key={index}/>)
        : <Cup kind="final"/>}
    </span>
  );
}

function ExternalLink({ href, children, copy, onClick, className }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      {children}
      <span className="m-sr">{copy.newTab}</span>
    </a>
  );
}

// The story and kit views reuse the desktop sections inside the legacy scope. The fallback holds a
// screenful, so the page does not jump when the section arrives.
function LegacyView({ children, copy }) {
  return (
    <LegacyPage>
      <Suspense fallback={<p className="m-cl-loading" role="status">{copy.loading}</p>}>{children}</Suspense>
    </LegacyPage>
  );
}

export function MobileClubView({ locale, copy, view, honours, onLanguageChange }) {
  const club = copy.club;
  const messages = getMessages(locale.toUpperCase());
  const hashes = CLUB_VIEWS[locale] || CLUB_VIEWS.tr;
  const year = new Date().getFullYear();
  // The crest is the root's hero; the story and kit views have none, so the bar stays solid there.
  const legacyView = view === "story" || view === "kit";
  const heroRef = useRef(null);
  useHeroOverlay(heroRef, !legacyView);

  if (legacyView) {
    return (
      <main className="m-screen m-club-view" id="main-content" tabIndex="-1">
        <h1 className="m-sr">{view === "story" ? club.storyTitle : club.kitTitle}</h1>
        <LegacyView copy={club}>
          {view === "story"
            ? <ClubIdentity copy={messages} locale={locale}/>
            : <JerseyShowcase copy={messages}/>}
        </LegacyView>
      </main>
    );
  }

  const topHonours = honours.slice(0, HONOURS_SHOWN);
  return (
    <main className="m-screen m-club m-screen--hero" id="main-content" tabIndex="-1">
      <h1 className="m-sr">{copy.tabs.club}</h1>

      {/* The crest centred in the desktop's ray light like a trophy on a plinth of light; the founding year under it,
          then the club's line in hero type and its promise. */}
      <section className="m-hero m-cl-hero" aria-labelledby="m-cl-story" ref={heroRef}>
        <span className="m-cl-rays" aria-hidden="true"/>
        <img className="m-cl-crest" src="/altair-crest-384.webp" alt="" width="384" height="384" decoding="async" fetchPriority="high"/>
        <div className="m-hero-copy">
          {club.founded && <p className="m-cl-founded">{club.founded}</p>}
          <h2 className="m-motto m-cl-title" id="m-cl-story">{club.storyTitle}</h2>
          <p className="m-cl-text m-cl-lede">{club.storyText}</p>
          <a className="m-link" href={hashes.story}>{club.storyLink}<span aria-hidden="true">&nbsp;→</span></a>
        </div>
      </section>

      <div className="m-cl-body">

        {/* What holds the team together: three words in display type, one line each, no numbering. */}
        <section className="m-cl-block m-cl-values" aria-labelledby="m-cl-values">
          <h2 className="m-cl-h" id="m-cl-values">{club.valuesTitle}</h2>
          <ul className="m-cl-values-list">
            {club.values.map((value) => (
              <li className="m-cl-value" key={value.title}>
                <span className="m-cl-value-name">{value.title}</span>
                <span className="m-cl-value-text">{value.text}</span>
              </li>
            ))}
          </ul>
        </section>

        {topHonours.length > 0 && (
          <section className="m-cl-block" aria-labelledby="m-cl-honours">
            <h2 className="m-cl-h" id="m-cl-honours">{club.honoursTitle}</h2>
            <ul className="m-cl-honours">
              {topHonours.map((honour) => (
                <li className="m-cl-honour" key={honour.id}>
                  {/* A count reads as a figure ("10×"); a mark with no number is a final, said as a word. */}
                  <span className="m-figure m-cl-mark">{/\d/.test(honour.mark) ? honour.mark : club.finalMark}</span>
                  <span className="m-cl-who">
                    <span className="m-cl-comp">{(honour.locales[locale] || honour.locales.tr).competition}</span>
                    <span className="m-cl-result">{(honour.locales[locale] || honour.locales.tr).result}</span>
                    <Cups mark={honour.mark}/>
                  </span>
                </li>
              ))}
            </ul>
            <a className="m-link" href={getRoutePath("honours", locale)}>{club.allHonours}<span aria-hidden="true">&nbsp;→</span></a>
          </section>
        )}

        <section className="m-cl-block m-cl-kit" aria-labelledby="m-cl-kit">
          <figure className="m-cl-figure">
            <img
              src="/jersey/altair-jersey-front-480.webp"
              srcSet="/jersey/altair-jersey-front-480.webp 480w, /jersey/altair-jersey-front-800.webp 800w"
              sizes="100vw"
              alt={club.kitAlt}
              width="1122"
              height="1402"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <div className="m-cl-kit-copy">
            <h2 className="m-cl-h" id="m-cl-kit">{club.kitTitle}</h2>
            <dl className="m-cl-details">
              {club.kitDetails.map((detail) => <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}</dd></div>)}
            </dl>
            <a className="m-link" href={hashes.kit}>{club.kitLink}<span aria-hidden="true">&nbsp;→</span></a>
          </div>
        </section>

        <section className="m-cl-block" aria-labelledby="m-cl-brands">
          <h2 className="m-cl-h" id="m-cl-brands">{club.brandsTitle}</h2>
          <p className="m-cl-text m-cl-brands-text">{club.brandsText}</p>
          <a className="m-link" href={getRoutePath("partnerships", locale)}>{club.brandsLink}<span aria-hidden="true">&nbsp;→</span></a>
        </section>

        <section className="m-cl-block m-cl-follow" id={hashes.follow.slice(1)} aria-labelledby="m-cl-follow">
          <h2 className="m-cl-h" id="m-cl-follow">{club.followTitle}</h2>
          <ul className="m-cl-channels">
            {SOCIAL_CHANNELS.map((channel) => (
              <li key={channel.cls}>
                <ExternalLink className="m-cl-channel" href={channel.url} copy={club} onClick={() => trackSocialOpen(CHANNEL_KEY[channel.cls], locale)}>
                  <span className="m-cl-channel-icon" aria-hidden="true"><SocialPlatformIcon platform={channel.cls}/></span>
                  <span className="m-cl-channel-name">{channel.platform}</span><span className="m-cl-channel-handle" translate="no">{channel.handle}</span>
                  <span className="m-cl-channel-go" aria-hidden="true">↗</span>
                </ExternalLink>
              </li>
            ))}
          </ul>
        </section>

        <section className="m-cl-block" aria-labelledby="m-cl-language">
          <h2 className="m-cl-h" id="m-cl-language">{club.languageTitle}</h2>
          {/* The shell's pill pair, as on every other switch; the buttons keep their language and its full name. */}
          <div className="m-seg m-seg--pills m-cl-lang" role="group" aria-labelledby="m-cl-language">
            {LANGUAGES.map((code) => (
              <button
                type="button"
                key={code}
                lang={code}
                aria-label={club.languages[code]}
                aria-pressed={locale === code}
                onClick={() => onLanguageChange(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
            <span className="m-seg-lens" aria-hidden="true" style={{ "--m-seg-index":Math.max(0, LANGUAGES.indexOf(locale)), "--m-seg-count":LANGUAGES.length }}/>
          </div>
        </section>

        <section className="m-cl-block m-cl-legal" aria-labelledby="m-cl-legal">
          <h2 className="m-sr" id="m-cl-legal">{club.legalTitle}</h2>
          <ul className="m-cl-legal-links">
            <li><ExternalLink className="m-link" href={SITE_LINKS.privacy} copy={club}>{club.privacy}</ExternalLink></li>
            <li><ExternalLink className="m-link" href={SITE_LINKS.terms} copy={club}>{club.terms}</ExternalLink></li>
          </ul>
          <p className="m-cl-copy">© {year} <span translate="no">ALTAIR eSports</span>. {club.rights}</p>
        </section>
      </div>
    </main>
  );
}

// The follow hash is an anchor on the root: nothing scrolls on a pushState, so bring the block into view.
export function MobileClub({ locale, hash, onLanguageChange }) {
  const view = getClubView(hash);
  useEffect(() => {
    if (view !== "follow") return;
    const target = document.getElementById(CLUB_VIEWS[locale].follow.slice(1));
    target?.scrollIntoView({ block:"start", behavior:"instant" });
  }, [locale, view]);
  return <MobileClubView locale={locale} copy={getMobileCopy(locale)} view={view} honours={HONOURS} onLanguageChange={onLanguageChange}/>;
}
