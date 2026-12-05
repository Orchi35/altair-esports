import { SITE_LINKS } from "../config/site.js";
import { getMessages } from "../i18n/messages.js";

// Home reuses the site's hero, match-centre and team-status wording so both layouts say the same thing.
function homeCopy(langCode, own) {
  const messages = getMessages(langCode);
  const { hero, matchCenter, quickStatus, pages } = messages;
  return Object.freeze({
    motto:hero.slogan,
    intro:hero.intro,
    countdownLabel:hero.countdownLabel,
    countdownUnits:hero.countdownUnits,
    countdownAnnouncement:hero.countdownAnnouncement,
    loading:matchCenter.loading,
    unavailable:matchCenter.error,
    noUpcoming:matchCenter.noUpcoming,
    seasonEnded:matchCenter.seasonEnded,
    rowLoading:pages.common.loading,
    rowUnavailable:quickStatus.unavailable,
    noResult:quickStatus.noResult,
    noStanding:quickStatus.noStanding,
    outcomes:quickStatus.formLabels,
    competition:"VPG Elite B",
    league:"Elite B",
    discord:SITE_LINKS.discord,
    twitch:SITE_LINKS.twitch,
    ...own,
  });
}

const COPY = Object.freeze({
  tr:Object.freeze({
    skip:"İçeriğe geç",
    back:"Geri",
    navLabel:"Ana gezinme",
    tabs:Object.freeze({ home:"Ana sayfa", matches:"Maçlar", squad:"Kadro", play:"Oyna", club:"Kulüp" }),
    home:homeCopy("TR", {
      join:"Bize katıl",
      meet:"Bizi tanı",
      nextMatch:"Sıradaki maç",
      lastMatch:"Son maç",
      versus:"vs",
      matchTime:"Maç saati",
      watch:"Twitch’te izle",
      newTab:" (yeni sekmede açılır)",
      teams:(count) => `${count} takım`,
      pointsShort:"p",
      fullTable:"Tüm tablo",
      updated:"Güncellendi",
      lastVerified:"Son doğrulanmış kayıt",
    }),
  }),
  en:Object.freeze({
    skip:"Skip to content",
    back:"Back",
    navLabel:"Main navigation",
    tabs:Object.freeze({ home:"Home", matches:"Matches", squad:"Squad", play:"Play", club:"Club" }),
    home:homeCopy("EN", {
      join:"Join us",
      meet:"Meet the club",
      nextMatch:"Next match",
      lastMatch:"Last match",
      versus:"vs",
      matchTime:"Match time",
      watch:"Watch on Twitch",
      newTab:" (opens in a new tab)",
      teams:(count) => `${count} teams`,
      pointsShort:"pts",
      fullTable:"Full table",
      updated:"Updated",
      lastVerified:"Last verified",
    }),
  }),
});

export function getMobileCopy(locale) {
  return COPY[locale] || COPY.tr;
}
