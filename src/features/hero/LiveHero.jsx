import { useEffect, useMemo, useState } from "react";
import { useNexData } from "../../hooks/useNexData.js";
import { useVpgData } from "../../hooks/useVpgData.js";
import { buildVpgHeroMatchCenter } from "./vpgHeroMatchCenter.js";
import { Hero } from "./Hero.jsx";

export function LiveHero({ copy, lang, locale }) {
  const { data, loading, failed } = useVpgData();
  const nex = useNexData();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const matchCenter = useMemo(() => buildVpgHeroMatchCenter({ nex, data, loading, failed, nowMs:now }), [nex, data, loading, failed, now]);
  return <Hero copy={copy} lang={lang} locale={locale} matchCenter={matchCenter} sourceUrl={matchCenter.sourceUrl}/>;
}

