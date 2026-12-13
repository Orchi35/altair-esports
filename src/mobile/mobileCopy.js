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

// Matches reuses the desktop match-centre wording: table abbreviations, source names, status lines.
function ordinal(n) {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] || "th"}`;
}

function matchesCopy(langCode, own) {
  const { matchCenter } = getMessages(langCode);
  const { table } = matchCenter;
  const tr = langCode === "TR";
  return Object.freeze({
    competition:matchCenter.competition,
    scrollLabel:table.scrollLabel,
    columns:Object.freeze({
      position:["#", table.rank],
      name:[table.team, table.team],
      played:[table.played, table.labels.played],
      won:[table.won, table.labels.won],
      drawn:[table.drawn, table.labels.drawn],
      lost:[table.lost, table.labels.lost],
      goalsFor:tr ? ["AG", "Atılan gol"] : ["GF", "Goals for"],
      goalsAgainst:tr ? ["YG", "Yenilen gol"] : ["GA", "Goals against"],
      goalDifference:[table.goalDifference, table.labels.goalDifference],
      points:tr ? [table.points, table.labels.points] : ["Pts", table.labels.points],
    }),
    outcomes:Object.freeze(tr
      ? { win:["G", "Galibiyet"], draw:["B", "Beraberlik"], loss:["M", "Mağlubiyet"] }
      : { win:["W", "Win"], draw:["D", "Draw"], loss:["L", "Loss"] }),
    // ALTAIR's place above the table: the rank as a figure with its word, then the line under the name.
    place:tr ? (position) => [`${position}.`, "sıra"] : (position) => [ordinal(position), "place"],
    spot:Object.freeze(tr
      ? { points:(n) => `${n} puan`, played:(n) => `${n} maç`, goalDifference:(value) => `averaj ${value}` }
      : { points:(n) => `${n} pts`, played:(n) => `${n} played`, goalDifference:(value) => `GD ${value}` }),
    // The race around ALTAIR, as [before, figure, after]: the figure is the lit part of the line.
    gaps:Object.freeze(tr
      ? {
        leader:(n) => ["Liderin ", `${n} puan`, " gerisinde"],
        above:(p, n) => [`${p}. sıranın `, `${n} puan`, " gerisinde"],
        below:(p, n) => [`${p}. sıranın `, `${n} puan`, " önünde"],
        level:(p) => [`${p}. sıra ile `, "puanlar eşit", ""],
      }
      : {
        leader:(n) => ["", n === 1 ? "1 pt" : `${n} pts`, " behind the leader"],
        above:(p, n) => ["", n === 1 ? "1 pt" : `${n} pts`, ` behind ${ordinal(p)}`],
        below:(p, n) => ["", n === 1 ? "1 pt" : `${n} pts`, ` clear of ${ordinal(p)}`],
        level:(p) => ["Level on points with ", ordinal(p), ""],
      }),
    next:tr ? "Sıradaki" : "Next",
    days:Object.freeze(tr ? { yesterday:"Dün", today:"Bugün", tomorrow:"Yarın" } : { yesterday:"Yesterday", today:"Today", tomorrow:"Tomorrow" }),
    sources:Object.freeze({
      vpg:Object.freeze({
        label:tr ? "VPG resmî kaynağı" : "Official VPG source",
        loading:tr ? "VPG verileri yükleniyor…" : "Loading VPG data…",
        unavailable:tr ? "VPG verilerine şu anda ulaşılamıyor. Resmî kaynağı kullanabilirsiniz." : "VPG data is unavailable. Please use the official source.",
      }),
      nex:Object.freeze({
        label:tr ? "Resmî lig sayfası" : "Official league page",
        loading:tr ? "Nex verileri yükleniyor…" : "Loading Nex data…",
        unavailable:tr ? "Lig verilerine şu anda ulaşılamıyor. Resmî lig sayfasını kullanabilirsiniz." : "League data is unavailable. Please use the official league page.",
      }),
      eml:Object.freeze({
        label:tr ? "Resmî lig sayfası" : "Official league page",
        loading:matchCenter.loading,
        unavailable:matchCenter.unavailableTitle,
      }),
    }),
    empty:Object.freeze(tr
      ? { standings:"Bu organizasyon için yayımlanmış puan durumu bulunmuyor.", fixtures:"Bu organizasyonda yayımlanmış fikstür bulunmuyor.", results:"Bu organizasyonda henüz sonuç bulunmuyor." }
      : { standings:"No published standings for this competition.", fixtures:"No published fixtures for this competition.", results:"No results in this competition yet." }),
    ...own,
  });
}

// Squad reuses the desktop LeagueSquad wording: loading, error, retry, league names and stat names.
function squadCopy(tr) {
  return Object.freeze({
    title:tr ? "Kadro" : "Squad",
    positionsLabel:tr ? "Pozisyonlar" : "Positions",
    count:(n) => (tr ? `${n} oyuncu` : n === 1 ? "1 player" : `${n} players`),
    leagueLabel:tr ? "Lig seçimi" : "Select league",
    leagues:Object.freeze({ vpg:"VPG", nex:"Nex Leagues" }),
    loading:tr ? "Kadro yükleniyor…" : "Loading squad…",
    unavailable:tr ? "Kadro şu anda yüklenemiyor." : "The squad is currently unavailable.",
    stale:tr ? "Son alınan kadro gösteriliyor." : "Showing the last available squad.",
    retry:tr ? "Tekrar dene" : "Retry",
    empty:tr ? "Kadro bilgisi henüz mevcut değil." : "Squad information is not yet available.",
    noPosition:tr ? "Mevki belirtilmedi" : "Position not listed",
    stats:Object.freeze(tr ? { apps:"maç", goals:"gol", assists:"asist" } : { apps:"apps", goals:"goals", assists:"assists" }),
    newTab:tr ? " (yeni sekmede açılır)" : " (opens in a new tab)",
  });
}

// Play reuses the Penalty page heading and tagline and the Builder name from the desktop navigation.
// A player's profile: the VPG season (the desktop profile's own wording) and the Nex League season.
function playerCopy(tr) {
  return Object.freeze({
    loadingTitle:tr ? "Oyuncu profili" : "Player profile",
    loading:tr ? "Profil yükleniyor…" : "Loading the profile…",
    notFound:tr ? "Oyuncu güncel VPG kadrosunda bulunamadı." : "Player not found in the current VPG squad.",
    unavailable:tr ? "Profil bilgilerine şu anda ulaşılamıyor." : "The profile is unavailable right now.",
    stale:tr ? "Son doğrulanmış profil bilgileri gösteriliyor." : "Showing the last verified profile details.",
    partial:tr ? "Bazı profil bilgilerine şu anda ulaşılamıyor." : "Some profile information is currently unavailable.",
    retry:tr ? "Tekrar dene" : "Retry",
    leagueLabel:tr ? "Maç ve istatistik ligi" : "League for matches and statistics",
    leagues:Object.freeze({ vpg:"VPG", nex:"Nex League" }),
    seasonTitle:tr ? "Sezon" : "Season",
    vpgSeason:(season) => (tr ? `Sezon ${season} · ALTAIR formasıyla tüm VPG organizasyonları` : `Season ${season} · every VPG competition with ALTAIR`),
    nexSeason:(season) => `Nex Süper Lig · ${season}`,
    rating:tr ? "ortalama puan" : "average rating",
    ratingOutOf:tr ? "10 üzerinden" : "out of 10",
    figures:Object.freeze(tr ? { apps:"maç", goals:"gol", assists:"asist" } : { apps:"played", goals:"goals", assists:"assists" }),
    formTitle:tr ? "Form" : "Form",
    formCaption:(count) => (tr ? `Son ${count} maçın puanı, en yenisi sağda` : `Rating in the last ${count} matches, newest at the right`),
    noRating:tr ? "puan yok" : "no rating",
    detailTitle:tr ? "Sezon detayı" : "Season detail",
    perMatch:(value) => (tr ? `maç başına ${value}` : `${value} per match`),
    stats:Object.freeze(tr
      ? { shots:"Şut", passes:"Pas", tackles:"Müdahale", saves:"Kurtarış", cleanSheets:"Gol yenmeyen maç", yellow:"Sarı kart", red:"Kırmızı kart", nexPasses:"Başarılı pas", nexTackles:"Başarılı müdahale", motm:"Maçın oyuncusu" }
      : { shots:"Shots", passes:"Passes", tackles:"Tackles", saves:"Saves", cleanSheets:"Clean sheets", yellow:"Yellow cards", red:"Red cards", nexPasses:"Completed passes", nexTackles:"Successful tackles", motm:"Player of the match" }),
    matchesTitle:tr ? "Maç maç" : "Match by match",
    matchesCount:(count) => (tr ? `${count} maç, en yenisi üstte` : `${count} matches, latest first`),
    showAll:(count) => (tr ? `Tüm sezonu göster (${count} maç)` : `Show the whole season (${count} matches)`),
    showLess:tr ? "Son 10 maçı göster" : "Show the last 10 matches",
    contribution:Object.freeze(tr
      ? { goals:(n) => `${n} gol`, assists:(n) => `${n} asist` }
      : { goals:(n) => (n === 1 ? "1 goal" : `${n} goals`), assists:(n) => (n === 1 ? "1 assist" : `${n} assists`) }),
    ratingLabel:tr ? "Maç puanı" : "Match rating",
    unknownMatch:tr ? "VPG karşılaşması" : "VPG match",
    noMatches:tr ? "Maç performansı henüz mevcut değil." : "Match performance is not yet available.",
    aboutTitle:tr ? "Hakkında" : "About",
    country:tr ? "Ülke / bölge" : "Country / region",
    joined:tr ? "VPG’ye katılım" : "Joined VPG",
    matchday:(round) => (tr ? `${round}. hafta` : `Matchday ${round}`),
    nex:Object.freeze({
      loading:tr ? "Nex oyuncu verileri yükleniyor…" : "Loading Nex player data…",
      unavailable:tr ? "Nex oyuncu verilerine şu anda ulaşılamıyor." : "Nex player data is currently unavailable.",
      staleFailed:tr ? "Nex bağlantısı kesildi. Son alınan kayıt gösteriliyor." : "Nex is unavailable. Showing the last available record.",
      stale:tr ? "Son doğrulanmış Nex kaydı gösteriliyor." : "Showing the last verified Nex record.",
      unlinked:tr ? "Bu oyuncu için doğrulanmış bir Nex hesabı eşleşmesi bulunmuyor." : "No verified Nex account is linked to this player.",
      notInRoster:tr ? "Bu oyuncu güncel ALTAIR Nex kadrosunda bulunmuyor." : "This player is not in the current ALTAIR Nex squad.",
      account:tr ? "Nex hesabı" : "Nex account",
      profile:tr ? "Nex profili" : "Nex profile",
      matchesTitle:tr ? "Son maçlar" : "Recent matches",
      matchesUnverified:tr ? "Nex maç geçmişi şu anda doğrulanamıyor. Resmî oyuncu profilinden kontrol edebilirsiniz." : "Nex match history could not be verified. Please check the official player profile.",
      noMatches:tr ? "Bu oyuncunun güncel Nex sezonunda yayımlanmış maç kaydı bulunmuyor." : "No published match record for this player in the current Nex season.",
      missing:tr ? "—: Nex tarafından henüz yayımlanmayan veri." : "—: Not yet published by Nex.",
      partial:tr ? " Bazı istatistikler yalnızca doğrulanmış maçları kapsar." : " Some statistics cover verified matches only.",
      matchesNote:tr ? "Oyuncunun Nex profilindeki son maçlardan ALTAIR’ın güncel lig sezonuna ait karşılaşmalar gösterilir." : "Recent matches from the player's Nex profile are limited to ALTAIR's current league season.",
    }),
    newTab:tr ? " (yeni sekmede açılır)" : " (opens in a new tab)",
  });
}

function playCopy(tr) {
  return Object.freeze({
    penaltyTitle:tr ? "Penaltı Arena." : "Penalty Arena.",
    tagline:tr ? "On penaltı. Tek hedef: zirve." : "Ten penalties. One goal: the top.",
    cta:tr ? "Oyna" : "Play",
    // How the game is played, said with the game's own numbers (passed in from its rules).
    facts:Object.freeze(tr
      ? { shots:"penaltı", panenka:"Panenka puanı", top:"tavan skor" }
      : { shots:"penalties", panenka:"Panenka points", top:"top score" }),
    best:tr ? "Rekorun" : "Your best",
    builderTitle:"FC27 Builder.",
    builderText:tr ? "FC27 Pro Clubs oyuncunu kur, kaydet ve paylaş." : "Build, save and share your FC27 Pro Clubs player.",
    // How a build is made, in the Builder's own order: [step, what it means].
    builderSteps:Object.freeze(tr
      ? [["Arketipini seç", (n) => `${n} arketip`], ["AP’ni dağıt", () => "Özellikleri sen kur"], ["Bağlantıyla paylaş", () => "Üyelik gerekmez"]]
      : [["Choose your archetype", (n) => `${n} archetypes`], ["Spend your AP", () => "Shape every attribute"], ["Share with a link", () => "No account needed"]]),
    builderLink:tr ? "Oyuncunu oluştur" : "Build your player",
    topWeek:tr ? "Bu hafta zirvede" : "Top this week",
  });
}

// Club gathers the home page identity, jersey and partnership wording plus the footer legal lines, so the
// phone says what the desktop sections and footer say.
function clubCopy(langCode, tr) {
  const { identity, jersey, sponsors, footer, nav, pages } = getMessages(langCode);
  return Object.freeze({
    // The club's page on a phone speaks for itself: the founding year, one short line and the promise behind it,
    // then what holds the team together, in the desktop identity's own words.
    founded:`${identity.foundedLabel} ${identity.founded.match(/\d{4}/)?.[0] || ""}`.trim(),
    storyTitle:tr ? "Tek arma. Tek takım." : "One badge. One team.",
    storyText:tr
      ? "ALTAIR’de kimse sahaya yalnız çıkmaz. Armayı, emeği ve yanındaki takım arkadaşını aynı özenle taşırız."
      : "At ALTAIR no one takes the field alone. We carry the badge, the work and the teammate beside us with the same care.",
    storyLink:tr ? "Hikâyemiz" : "Our story",
    valuesTitle:identity.mottoLabel,
    values:Object.freeze(identity.cards.map(({ title, text }) => Object.freeze({ title, text }))),
    honoursTitle:tr ? "Kupa dolabı" : "Trophy cabinet",
    allHonours:tr ? "Tüm başarılar" : "All honours",
    finalMark:"Final",
    kitTitle:jersey.title.join(" "),
    kitDetails:Object.freeze(jersey.details.map(({ label, value }) => Object.freeze({ label, value }))),
    kitAlt:jersey.frontAlt,
    kitLink:tr ? "Formayı gör" : "See the kit",
    brandsTitle:sponsors.title.join(" "),
    brandsText:tr
      ? "Markanızı ALTAIR’in maç günlerine, yayınlarına ve topluluğuna birlikte taşıyalım."
      : "Let’s bring your brand into ALTAIR’s matchdays, streams and community, together.",
    brandsLink:tr ? "Markalar için" : "For brands",
    followTitle:tr ? "Bizi takip et" : "Follow us",
    languageTitle:nav.langHead,
    languages:Object.freeze({ tr:"Türkçe", en:"English" }),
    legalTitle:tr ? "Yasal" : "Legal",
    privacy:footer.privacy,
    terms:footer.terms,
    rights:tr ? "Tüm hakları saklıdır." : "All rights reserved.",
    newTab:tr ? " (yeni sekmede açılır)" : " (opens in a new tab)",
    loading:pages.common.loading,
  });
}

const COPY = Object.freeze({
  tr:Object.freeze({
    skip:"İçeriğe geç",
    back:"Geri",
    switchLanguage:"Türkçe seçili, İngilizceye geç",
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
      points:(count) => `${count} puan`,
      leaguePosition:"Lig sırası",
      formTitle:"Form · son 5",
      formOrder:"eskiden yeniye",
      squadTitle:"Kadro",
      squadAll:"Tümü",
      fullTable:"Tüm tablo",
      leagueTable:"Elite B tablosu",
      updated:"Güncellendi",
      lastVerified:"Son doğrulanmış kayıt",
    }),
    matches:matchesCopy("TR", {
      title:"Maçlar",
      choose:"Organizasyon seç",
      viewsLabel:"Görünüm",
      views:Object.freeze({ standings:"Puan", fixtures:"Fikstür", results:"Sonuçlar" }),
      standingsTitle:"Puan Durumu",
      allColumns:"Tüm sütunlar",
      teams:(count) => `${count} takım`,
      tba:"Tarih bekleniyor",
      updated:"Güncellendi",
      lastVerified:"Son doğrulanmış kayıt",
      newTab:" (yeni sekmede açılır)",
    }),
    squad:squadCopy(true),
    play:playCopy(true),
    player:playerCopy(true),
    club:clubCopy("TR", true),
  }),
  en:Object.freeze({
    skip:"Skip to content",
    back:"Back",
    switchLanguage:"English selected, switch to Turkish",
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
      points:(count) => count === 1 ? "1 point" : `${count} points`,
      leaguePosition:"League position",
      formTitle:"Form · last 5",
      formOrder:"oldest to newest",
      squadTitle:"Squad",
      squadAll:"All",
      fullTable:"Full table",
      leagueTable:"Elite B table",
      updated:"Updated",
      lastVerified:"Last verified",
    }),
    matches:matchesCopy("EN", {
      title:"Matches",
      choose:"Choose a competition",
      viewsLabel:"View",
      views:Object.freeze({ standings:"Standings", fixtures:"Fixtures", results:"Results" }),
      standingsTitle:"Standings",
      allColumns:"All columns",
      teams:(count) => `${count} teams`,
      tba:"Date to be announced",
      updated:"Updated",
      lastVerified:"Last verified",
      newTab:" (opens in a new tab)",
    }),
    squad:squadCopy(false),
    play:playCopy(false),
    player:playerCopy(false),
    club:clubCopy("EN", false),
  }),
});

export function getMobileCopy(locale) {
  return COPY[locale] || COPY.tr;
}
