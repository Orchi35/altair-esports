import { getRoutePath } from "../../app/routes.js";
import { BackIcon } from "./MobileIcons.jsx";

// When this entry was opened in the app from the back target (useLocaleRoute records the path each entry came
// from), the arrow steps back through history, so the system back gesture afterwards does not return to this
// page. Opened any other way (a deep link, a reload of a page reached from elsewhere), it stays a plain link.
function stepBack(event, backHref) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (window.history.state?.from !== backHref) return;
  event.preventDefault();
  window.history.back();
}

const LANGUAGES = ["tr", "en"];

// The site language at the bar's right on every screen: TR and EN, the current one lit. Each button says its
// language in full to a screen reader and carries its own lang.
function LanguageSwitch({ locale, copy, onChange }) {
  return (
    <div className="m-lang" role="group" aria-label={copy.club.languageTitle}>
      {LANGUAGES.map((code) => (
        <button type="button" key={code} lang={code} aria-label={copy.club.languages[code]} aria-pressed={locale === code} onClick={() => onChange(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

// The wordmark names the club where nothing else does: Home, and screens without a title. A tab root whose hero
// carries its own title passes wordmark={false} and keeps only the crest.
export function MobileTopBar({ title, backHref, locale, copy, overlay = false, wordmark = !title, onLanguageChange }) {
  return (
    <header className={overlay ? "m-topbar m-topbar--overlay" : "m-topbar"}>
      {backHref ? (
        <a className="m-back" href={backHref} aria-label={copy.back} onClick={(event) => stepBack(event, backHref)}><BackIcon/></a>
      ) : (
        <a className="m-mark" href={getRoutePath("home", locale)} aria-label="ALTAIR eSports">
          <img className="m-mark-crest" src="/altair-crest-96.webp" alt="" width="96" height="96" decoding="async"/>
          {wordmark ? <img className="m-mark-wordmark" src="/altair-wordmark.svg" alt="" width="460" height="64" decoding="async"/> : null}
        </a>
      )}
      {title ? <p className="m-topbar-title">{title}</p> : null}
      {onLanguageChange ? <LanguageSwitch locale={locale} copy={copy} onChange={onLanguageChange}/> : null}
    </header>
  );
}
