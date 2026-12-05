import { getRoutePath } from "../../app/routes.js";
import { MOBILE_TABS } from "../mobileRoutes.js";
import { ClubIcon, HomeIcon, MatchesIcon, PlayIcon, SquadIcon } from "./MobileIcons.jsx";

const TAB_ICONS = Object.freeze({ home:HomeIcon, matches:MatchesIcon, squad:SquadIcon, play:PlayIcon, club:ClubIcon });

export function MobileTabBar({ active, locale, copy, onSelect }) {
  return (
    <nav className="m-tabbar" aria-label={copy.navLabel}>
      {MOBILE_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab];
        const isActive = tab === active;
        return (
          <a
            key={tab}
            className="m-tab"
            href={getRoutePath(tab, locale)}
            aria-current={isActive ? "page" : undefined}
            onClick={onSelect ? (event) => onSelect(tab, event) : undefined}
          >
            <Icon/>
            <span>{copy.tabs[tab]}</span>
          </a>
        );
      })}
    </nav>
  );
}
