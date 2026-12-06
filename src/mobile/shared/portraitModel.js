import { getLeaguePlayerImage, LEAGUE_PLAYER_IMAGES } from "../../features/squad/leaguePlayerImages.js";
import { groupLeaguePlayers } from "../../features/squad/leagueRosterModel.js";

const ISTANBUL_DAY = new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit" });

// The club's day: the hero changes at midnight in Istanbul, not at midnight UTC.
export function istanbulDateKey(nowMs) {
  return ISTANBUL_DAY.format(new Date(nowMs));
}

// FNV-1a over the date string: the same day always gives the same player, and neighbouring days spread out.
export function pickDailyHeroId(dateKey, ids) {
  if (!ids?.length) return null;
  let hash = 0x811c9dc5;
  for (const char of String(dateKey)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return ids[hash % ids.length];
}

// The Home hero is chosen from the portrait map alone, so the image is known before any data arrives.
export function dailyHeroImage(nowMs) {
  const portraits = LEAGUE_PLAYER_IMAGES.vpg;
  const id = pickDailyHeroId(istanbulDateKey(nowMs), Object.keys(portraits));
  if (!id) return null;
  return { id, src:portraits[id].src, objectPosition:portraits[id].objectPosition || "50% 0%" };
}

export function mostAppearances(players) {
  let best = null;
  for (const player of players || []) {
    if (!Number.isFinite(player?.apps) || player.apps <= 0) continue;
    if (!best || player.apps > best.apps) best = player;
  }
  return best;
}

// Players with art, in the squad's own order: goalkeepers, defence, midfield, attack, then anything else.
export function portraitPlayers(players, league, locale) {
  return groupLeaguePlayers(players || [], locale)
    .flatMap((group) => group.players)
    .filter((player) => getLeaguePlayerImage(league, player.id, player.profileId)?.src);
}

export function initials(name) {
  return String(name || "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "AL";
}
