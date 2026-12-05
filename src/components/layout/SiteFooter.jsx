import { getLocalizedSectionHref, getRoutePath } from "../../app/routes.js";
import "./footer-refresh.css";
import { SITE_LINKS } from "../../config/site.js";
import { trackSocialOpen } from "../../services/analytics/actions.js";
import { AquilaMark } from "./AquilaMark.jsx";
import { SocialPlatformIcon } from "../../features/social/SocialPlatformIcon.jsx";

// An external label with its ↗. The last word and the mark never wrap apart, so a two-line
// label ends "Ligi ↗" instead of leaving the mark alone on the next line.
function ExternalLabel({ text }) {
  const label = String(text ?? "");
  const split = label.lastIndexOf(" ") + 1;
  return <>{label.slice(0, split)}<span className="shell-footer-keep">{label.slice(split)}<svg className="shell-footer-ext" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5h5.5V7M8.5 1.5L1.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg></span></>;
}

export function SiteFooter({ copy, competitionUrl, competitionLabel, locale }) {
  const tr = locale === "tr";
  const year = new Date().getFullYear();
  const groups = [
    {
      id:"matches",
      title:tr ? "Maçlar" : "Matches",
      links:[
        { label:tr ? "Maç Merkezi" : "Match Center", url:getRoutePath("matches", locale) },
        { label:tr ? "Fikstür" : "Fixtures", url:getLocalizedSectionHref(locale, "fixtures") },
        { label:tr ? "Sonuçlar" : "Results", url:getLocalizedSectionHref(locale, "results") },
        { label:tr ? "Puan durumu" : "League table", url:getLocalizedSectionHref(locale, "standings") },
        competitionUrl && { label:competitionLabel || "eMajor League", url:competitionUrl, external:true },
      ].filter(Boolean),
    },
    {
      id:"club",
      title:copy.footer.titles.club,
      links:[
        { label:tr ? "Kadro" : "Squad", url:getRoutePath("squad", locale) },
        { label:tr ? "Hikâyemiz" : "Our story", url:getLocalizedSectionHref(locale, "identity") },
        { label:tr ? "Başarılar" : "Honours", url:getRoutePath("honours", locale) },
        { label:tr ? "Forma" : "Jersey", url:getLocalizedSectionHref(locale, "jersey") },
        { label:tr ? "İş birlikleri" : "Partnerships", url:getRoutePath("partnerships", locale) },
      ],
    },
    {
      id:"play",
      title:tr ? "Oyna" : "Play",
      links:[
        { label:tr ? "Penaltı Arena" : "Penalty Arena", url:getRoutePath("penalty", locale) },
        { label:"FC27 Builder", url:getRoutePath("builder", locale) },
      ],
    },
    {
      id:"follow",
      title:tr ? "Takip et" : "Follow",
      links:[
        { label:"Twitch", url:SITE_LINKS.twitch, external:true, channel:"twitch" },
        { label:"YouTube", url:SITE_LINKS.youtube, external:true, channel:"youtube" },
        { label:tr ? "eMajor League profili" : "eMajor League profile", url:SITE_LINKS.emlTeam, external:true },
      ],
    },
  ];
  const newTab = tr ? "yeni sekmede açılır" : "opens in a new tab";
  // The three ways to reach the club, each saying what it is for. Instagram is where the
  // partnerships page also sends brands that would rather write directly.
  const contact = [
    { key:"dc", label:"Discord", note:tr ? "Topluluk ve maç günü sohbeti" : "Community and matchday chat", url:SITE_LINKS.discord, external:true, channel:"discord" },
    { key:"ig", label:"Instagram", note:tr ? "Duyurular ve doğrudan mesaj" : "News and direct messages", url:SITE_LINKS.instagram, external:true, channel:"instagram" },
    { key:"brand", label:tr ? "İş birliği başvurusu" : "Partnership enquiry", note:tr ? "Markalar için form ve medya kiti" : "Form and media kit for brands", url:`${getRoutePath("partnerships", locale)}#partnership-form` },
  ];

  return (
    <footer className="footer footer-refresh shell-footer">
      <div className="container">
        <div className="shell-footer-top">
          <div className="shell-footer-brand">
            <a className="shell-footer-mark" href={getRoutePath("home", locale)} aria-label={tr ? "ALTAIR eSports ana sayfa" : "ALTAIR eSports home"}>
              <img src="/logo-ui.png" alt="" width="256" height="256" loading="lazy" decoding="async"/>
            </a>
            <div>
              <p className="shell-footer-name" translate="no">ALTAIR eSports</p>
              <p className="shell-footer-bio">{copy.footer.bio}</p>
            </div>
          </div>
          <section className="shell-footer-contact" aria-labelledby="footer-contact">
            <h2 className="shell-footer-title" id="footer-contact">{tr ? "Bize ulaşın" : "Get in touch"}</h2>
            <ul>
              {contact.map((item) => (
                <li key={item.key}>
                  <a
                    href={item.url}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    onClick={item.channel ? () => trackSocialOpen(item.channel, locale) : undefined}
                  >
                    <span className="shell-footer-contact-icon" aria-hidden="true">
                      {item.key === "brand"
                        ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
                        : <SocialPlatformIcon platform={item.key}/>}
                    </span>
                    <span className="shell-footer-contact-text"><strong>{item.external ? <ExternalLabel text={item.label}/> : item.label}</strong><small>{item.note}</small></span>
                    {item.external && <span className="sr-only"> ({newTab})</span>}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <nav className="shell-footer-map" aria-label={tr ? "Site haritası" : "Site map"}>
          {groups.map((group) => (
            <div className="shell-footer-col" key={group.id}>
              <h2 className="shell-footer-title" id={`footer-${group.id}`}>{group.title}</h2>
              <ul className="shell-footer-links" aria-labelledby={`footer-${group.id}`}>
                {group.links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      onClick={link.channel ? () => trackSocialOpen(link.channel, locale) : undefined}
                    >
                      {link.external ? <ExternalLabel text={link.label}/> : link.label}
                      {link.external && <span className="sr-only"> ({newTab})</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shell-footer-legal">
          <p>© {year} <span translate="no">ALTAIR eSports</span>. {tr ? "Tüm hakları saklıdır." : "All rights reserved."}</p>
          {/* Where the name comes from, kept as a quiet line instead of a second sign-off. */}
          <p className="shell-footer-sky">
            <AquilaMark className="shell-footer-aquila"/>
            <span>{tr ? "Altair, Kartal takımyıldızının en parlak yıldızı. Adımızı ondan alıyoruz." : "Altair is the brightest star of Aquila, the Eagle. We take our name from it."}</span>
          </p>
          <ul>
            <li><a href={SITE_LINKS.privacy} target="_blank" rel="noopener noreferrer"><ExternalLabel text={copy.footer.privacy}/><span className="sr-only"> ({newTab})</span></a></li>
            <li><a href={SITE_LINKS.terms} target="_blank" rel="noopener noreferrer"><ExternalLabel text={copy.footer.terms}/><span className="sr-only"> ({newTab})</span></a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
