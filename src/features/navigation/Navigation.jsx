import { isWinterTheme } from "../../utils/winterTheme.js";
import { useEffect, useRef, useState } from "react";
import { getLocalizedSectionHref, getRoutePath } from "../../app/routes.js";
import { LANG_OPTIONS } from "../../i18n/messages.js";
import { trackLanguageSwitch } from "../../services/analytics/actions.js";
import { SITE_LINKS } from "../../config/site.js";

// Arrow that marks a link leaving the site (Discord opens in a new tab).
function ExternalMark() {
  return (
    <svg className="nav-external-mark" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M3 1.5h5.5V7M8.5 1.5 1.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// The Club menu lists pages whose names alone don't say what is on them, so each entry carries a
// one-line note.
function ClubMenu({ label, links, activeSection, onNavigate }) {
  const ref = useRef(null);
  useEffect(() => {
    const close = (event) => {
      if (!ref.current?.contains(event.target)) ref.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <details className="nav-club" ref={ref} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.removeAttribute("open");
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && ref.current?.open) {
        event.preventDefault();
        event.stopPropagation();
        ref.current.removeAttribute("open");
        ref.current.querySelector("summary").focus();
      }
    }}>
      <summary className={links.some((link) => link[2] === activeSection) ? "active" : undefined}>{label}<svg className="nav-club-caret" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></summary>
      <ul className="nav-club-panel">
        {links.map(([href, text, section, note]) => (
          <li key={href}>
            <a href={href} aria-current={activeSection === section ? "location" : undefined} onClick={() => {
              ref.current.removeAttribute("open");
              onNavigate?.();
            }}>
              <span className="nav-club-item">{text}</span>
              {note && <span className="nav-club-note">{note}</span>}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Both languages stay on screen, so switching is one click: the current one is marked and the
// other moves the page to its equivalent route.
function LanguageSwitch({ activeLang, label, className, onSelect }) {
  return (
    <div className={className} role="group" aria-label={label}>
      {[...LANG_OPTIONS].reverse().map((option) => (
        <button
          type="button"
          key={option.code}
          className="nav-lang-option"
          lang={option.locale}
          aria-pressed={activeLang === option.code}
          onClick={() => onSelect(option.locale)}
        >
          <span aria-hidden="true">{option.code}</span>
          <span className="sr-only">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

const FOCUSABLE_SELECTOR = [
  "summary",
  "a[href]",
  "button:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function restoreFocus(ref) {
  window.requestAnimationFrame(() => ref.current?.focus({ preventScroll:true }));
}

export function Navigation({ scrolled, activeLang, activeSection, locale, page, onLanguageChange, copy }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const mobilePanelRef = useRef(null);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => {
      mobilePanelRef.current?.querySelector(FOCUSABLE_SELECTOR)?.focus();
    });

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileMenuOpen(false);
        restoreFocus(mobileTriggerRef);
        return;
      }
      if (event.key !== "Tab") return;

      const focusableItems = [...(mobilePanelRef.current?.querySelectorAll(FOCUSABLE_SELECTOR) || [])].filter((item) => item.getClientRects().length > 0);
      if (!focusableItems.length) return;
      const firstItem = focusableItems[0];
      const lastItem = focusableItems.at(-1);
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    restoreFocus(mobileTriggerRef);
  };

  const selectLanguage = (code) => {
    if (code !== locale) trackLanguageSwitch(code, page);
    onLanguageChange(code);
  };

  const selectSheetLanguage = (code) => {
    selectLanguage(code);
    closeMobileMenu();
  };

  const isTurkish = activeLang === "TR";
  const isHome = page === "home";
  const joinLabel = isTurkish ? "Bize Katıl" : "Join Us";
  const hereLabel = isTurkish ? "Buradasınız" : "You are here";
  const newTabNote = isTurkish ? " (Discord, yeni sekmede açılır)" : " (Discord, opens in a new tab)";
  const homeHref = getRoutePath("home", locale);
  const matchesLink = [getLocalizedSectionHref(locale, "match-center"), copy.nav.links.matchCenter, "match-center"];
  const squadLink = [getRoutePath("squad", locale), isTurkish ? "Kadro" : "Squad", "squad"];
  const clubLinks = [
    [getLocalizedSectionHref(locale, "identity"), isTurkish ? "Hikâyemiz" : "Our Story", "identity", isTurkish ? "Kulübün kimliği ve kuruluşu" : "Who we are and how we started"],
    [getRoutePath("honours", locale), isTurkish ? "Başarılar" : "Honours", "honours", isTurkish ? "Kupalar ve sezon sonuçları" : "Trophies and season results"],
    [getLocalizedSectionHref(locale, "jersey"), copy.nav.links.jersey, "jersey", isTurkish ? "2026 takım forması" : "The 2026 team kit"],
  ];
  const partnershipsLink = [getRoutePath("partnerships", locale), isTurkish ? "İş Birlikleri" : "Partnerships", "sponsors", isTurkish ? "Markalar için medya kiti ve başvuru" : "Media kit and enquiries for brands"];
  const playLinks = [
    [getRoutePath("penalty", locale), isTurkish ? "Penaltı Arena" : "Penalty Arena", "penalty", isTurkish ? "Tarayıcıda penaltı oyunu" : "A penalty game in your browser"],
    [getRoutePath("builder", locale), "FC27 Builder", "builder", isTurkish ? "Pro Clubs oyuncu yapını planla" : "Plan your Pro Clubs player build"],
  ];
  const quickLinks = [
    [matchesLink[0], isTurkish ? "Maçlar" : "Matches", "match-center"],
    squadLink,
  ];
  // On the homepage the sheet marks "Home" only; scroll-spy marking stays on the desktop bar.
  const isSheetCurrent = (sectionId) => !isHome && activeSection === sectionId;
  const desktopLink = ([href, label, sectionId]) => (
    <li key={href}>
      <a
        href={href}
        className={activeSection === sectionId ? "active" : undefined}
        aria-current={activeSection === sectionId ? "location" : undefined}
      >
        {label}
      </a>
    </li>
  );
  const sheetLink = ([href, label, sectionId, note], size = "md") => {
    const current = sectionId === "home" ? isHome : isSheetCurrent(sectionId);
    return (
      <li key={href}>
        <a
          href={href}
          className={`nav-sheet-link nav-sheet-link--${size}${current ? " active" : ""}`}
          aria-current={current ? "page" : undefined}
          onClick={closeMobileMenu}
        >
          <span className="nav-sheet-label">{label}</span>
          {note && <span className="nav-sheet-note">{note}</span>}
          {current && <span className="nav-sheet-here">{hereLabel}</span>}
        </a>
      </li>
    );
  };

  return (
    <nav className={`nav${scrolled ? " scrolled" : ""}`} aria-label={activeLang === "TR" ? "Ana menü" : "Main navigation"} data-winter={isWinterTheme() || undefined}>
      <div className="nav-left">
        <a href={homeHref} className="nav-logo" aria-label="ALTAIR eSports">
          <img src="/logo-ui.png" alt="" aria-hidden="true" className="nav-logo-img" width="256" height="256" decoding="async" />
          <div className="nav-wm">
            <img className="nav-altair-wordmark" src="/altair-wordmark.svg" alt="ALTAIR" width="138" height="24"/>
          </div>
        </a>
      </div>
      <ul className="nav-links">
        {desktopLink(matchesLink)}
        {desktopLink(squadLink)}
        <li><ClubMenu label={isTurkish ? "Kulüp" : "Club"} links={clubLinks} activeSection={activeSection}/></li>
        {playLinks.map((link) => desktopLink(link))}
        {desktopLink(partnershipsLink)}
      </ul>
      <ul className="nav-quick">
        {quickLinks.map((link) => desktopLink(link))}
      </ul>
      <div className="nav-right">
        <LanguageSwitch activeLang={activeLang} label={copy.nav.langHead} className="nav-lang-switch" onSelect={selectLanguage}/>
        <a href={SITE_LINKS.discord} target="_blank" rel="noopener noreferrer" className="nav-cta">
          {joinLabel}
          <ExternalMark/>
          <span className="sr-only">{newTabNote}</span>
        </a>
        <div className="nav-menu" ref={mobileMenuRef}>
          <button
            type="button"
            className={`nav-menu-toggle${mobileMenuOpen ? " active" : ""}`}
            aria-label={mobileMenuOpen ? copy.nav.menuClose : copy.nav.menu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            ref={mobileTriggerRef}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span className="nav-menu-toggle-bars" aria-hidden="true"><i/><i/></span>
            <span className="nav-menu-toggle-label" aria-hidden="true">{copy.nav.menu}</span>
          </button>
          {mobileMenuOpen && (
            <>
              <button
                type="button"
                className="nav-mobile-backdrop"
                aria-label={copy.nav.menuClose}
                tabIndex="-1"
                onClick={closeMobileMenu}
              />
              <div
                className="nav-mobile-panel nav-sheet"
                id="mobile-navigation"
                role="dialog"
                aria-modal="true"
                aria-labelledby="mobile-navigation-title"
                ref={mobilePanelRef}
              >
                <div className="nav-sheet-head">
                  <span className="nav-mobile-head" id="mobile-navigation-title">{copy.nav.menu}</span>
                  <button type="button" className="nav-sheet-close" onClick={closeMobileMenu}>
                    <span>{isTurkish ? "Kapat" : "Close"}</span>
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
                  </button>
                </div>
                <div className="nav-sheet-body">
                  <ul className="nav-mobile-links nav-sheet-primary">
                    {sheetLink([homeHref, isTurkish ? "Ana Sayfa" : "Home", "home"], "lg")}
                    {sheetLink(matchesLink, "lg")}
                    {sheetLink(squadLink, "lg")}
                  </ul>
                  <section className="nav-sheet-group" aria-labelledby="nav-sheet-club">
                    <h2 className="nav-sheet-group-title" id="nav-sheet-club">{isTurkish ? "Kulüp" : "Club"}</h2>
                    <ul className="nav-mobile-links">
                      {clubLinks.map((link) => sheetLink(link))}
                      {sheetLink(partnershipsLink)}
                    </ul>
                  </section>
                  <section className="nav-sheet-group" aria-labelledby="nav-sheet-play">
                    <h2 className="nav-sheet-group-title" id="nav-sheet-play">{isTurkish ? "Oyna" : "Play"}</h2>
                    <ul className="nav-mobile-links">
                      {playLinks.map((link) => sheetLink(link))}
                    </ul>
                  </section>
                </div>
                <div className="nav-sheet-foot">
                  <LanguageSwitch activeLang={activeLang} label={copy.nav.langHead} className="nav-sheet-lang" onSelect={selectSheetLanguage}/>
                  <a href={SITE_LINKS.discord} target="_blank" rel="noopener noreferrer" className="nav-mobile-primary" onClick={closeMobileMenu}>
                    <span>{joinLabel}</span>
                    <span className="nav-sheet-external">Discord<ExternalMark/></span>
                    <span className="sr-only">{newTabNote}</span>
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
