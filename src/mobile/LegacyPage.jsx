// Hosts a reused desktop page. `.site` carries the legacy CSS scope the page was written against.
export function LegacyPage({ children }) {
  return <div className="site m-legacy">{children}</div>;
}
