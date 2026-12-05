import { useEffect, useMemo, useState } from "react";
import { useVpgData } from "../../hooks/useVpgData.js";
import { buildVpgHeroMatchCenter } from "./vpgHeroMatchCenter.js";
import { Hero } from "./Hero.jsx";

export function LiveHero({ copy, lang, locale }) {
  const { data, loading, failed } = useVpgData();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const matchCenter = useMemo(() => buildVpgHeroMatchCenter({ data, loading, failed, nowMs:now }), [data, loading, failed, now]);
  return <Hero copy={copy} lang={lang} locale={locale} matchCenter={matchCenter} sourceUrl="https://virtualprogaming.com/team/ALTAIR-eSports/matches"/>;
}

