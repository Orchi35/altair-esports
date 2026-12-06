// Facts about a VPG player that the desktop profile and the phone profile both show.

const SUBDIVISIONS = { "GB-ENG":["İngiltere", "England"], "GB-SCT":["İskoçya", "Scotland"], "GB-WLS":["Galler", "Wales"], "GB-NIR":["Kuzey İrlanda", "Northern Ireland"] };

export function countryName(code, locale) {
  if (!code) return null;
  const key = String(code).toUpperCase();
  if (SUBDIVISIONS[key]) return SUBDIVISIONS[key][locale === "tr" ? 0 : 1];
  try {
    return new Intl.DisplayNames([locale], { type:"region" }).of(key.split("-")[0]) || code;
  } catch {
    return code;
  }
}

// A player usually has the same name on every platform. Accounts that share a name are listed
// once with their platforms, so the facts don't repeat the same handle three times.
export function groupAccounts(accounts, tr) {
  const platforms = [["PlayStation", accounts?.playstation], ["Xbox", accounts?.xbox], ["EA", accounts?.ea]].filter(([, value]) => value);
  const byName = new Map();
  platforms.forEach(([platform, value]) => byName.set(value, [...(byName.get(value) || []), platform]));
  return [...byName].map(([value, names]) => [names.length === 1 && names[0] === "EA" ? (tr ? "EA hesabı" : "EA account") : `${names.join(", ")}${tr ? " hesabı" : " account"}`, value]);
}
