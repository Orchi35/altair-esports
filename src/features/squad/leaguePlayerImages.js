// Add artwork by league and stable provider player ID, never by display name.
// Example: vpg: { "732864": { src:"/players/vpg/732864.webp", objectPosition:"50% 20%" } }
export const LEAGUE_PLAYER_IMAGES = {
  vpg: {
    "939666": { src: "/players/vpg/939666-720.webp", objectPosition: "50% 0%" }, // dingolobingo
    "894619": { src: "/players/vpg/894619-720.webp", objectPosition: "50% 0%" }, // Cemuygun58
    "927200": { src: "/players/vpg/927200-720.webp", objectPosition: "50% 0%" }, // Swindler3r
    "916844": { src: "/players/vpg/916844-720.webp", objectPosition: "50% 0%" }, // GocebeEno
    "951110": { src: "/players/vpg/951110-720.webp", objectPosition: "50% 0%" }, // ardaygz1o
    "869359": { src: "/players/vpg/869359-720.webp", objectPosition: "50% 0%" }, // HzrqKing
    "829482": { src: "/players/vpg/829482-720.webp", objectPosition: "50% 0%" }, // yakupeyz
    "949390": { src: "/players/vpg/949390-720.webp", objectPosition: "50% 0%" }, // Yalazi
    "759748": { src: "/players/vpg/759748-720.webp", objectPosition: "50% 0%" }, // BlackinN35
    "869642": { src: "/players/vpg/869642-720.webp", objectPosition: "50% 0%" }, // LethalGullit
    "836365": { src: "/players/vpg/836365-720.webp", objectPosition: "50% 0%" }, // Michy
    "946408": { src: "/players/vpg/946408-720.webp", objectPosition: "50% 0%" }, // raindrxps
    "927266": { src: "/players/vpg/927266-720.webp", objectPosition: "50% 0%" }, // Tru-Ardas
    "701340": { src: "/players/vpg/701340-720.webp", objectPosition: "50% 0%" }, // ByakuzaD
    "860664": { src: "/players/vpg/860664-720.webp", objectPosition: "50% 0%" }, // creedxzenci
    "845171": { src: "/players/vpg/845171-720.webp", objectPosition: "50% 0%" }, // egehanski
    "893787": { src: "/players/vpg/893787-720.webp", objectPosition: "50% 0%" }, // mcb06099
    "732864": { src: "/players/vpg/732864-720.webp", objectPosition: "50% 0%" }, // ORC-HI
    "887118": { src: "/players/vpg/887118-720.webp", objectPosition: "50% 0%" }, // SOH-Chucky
    "868786": { src: "/players/vpg/868786-720.webp", objectPosition: "50% 0%" }, // Xwrdodo
  },
  nex: {},
};

// Each portrait is published at 360 and 720 px wide ("-360.webp", "-720.webp"); the sources in
// public/players/vpg/*.png are kept for the social-card generator and are not served to pages.
const PORTRAIT_720 = /-720\.webp$/;

export function smallPortraitSrc(src) {
  return src && PORTRAIT_720.test(src) ? src.replace(PORTRAIT_720, "-360.webp") : src;
}

export function portraitSrcSet(src) {
  return src && PORTRAIT_720.test(src) ? `${smallPortraitSrc(src)} 360w, ${src} 720w` : undefined;
}

export function getLeaguePlayerImage(league, playerId, profileId) {
  const portrait = LEAGUE_PLAYER_IMAGES[league]?.[String(playerId)];
  if (!portrait && league === "nex" && profileId) {
    return LEAGUE_PLAYER_IMAGES.vpg[profileId] ?? null;
  }
  return portrait ?? null;
}
