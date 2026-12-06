import { getRoutePath } from "../../app/routes.js";
import { MOBILE_TABS } from "../mobileRoutes.js";
import { ClubIcon, HomeIcon, MatchesIcon, PlayIcon, SquadIcon } from "./MobileIcons.jsx";

const TAB_ICONS = Object.freeze({ home:HomeIcon, matches:MatchesIcon, squad:SquadIcon, play:PlayIcon, club:ClubIcon });

// `active` is the tab the route belongs to (none on a page outside the tabs, such as the 404). `current` says how
// it is current: "page" on the tab root itself, "true" on a page inside that tab (a profile, a match, a club view).
export function MobileTabBar({ active, current = "page", locale, copy, onSelect }) {
  const activeIndex = MOBILE_TABS.indexOf(active);
  return (
    <nav className="m-tabbar" aria-label={copy.navLabel}>
      {/* One lens of brighter glass under the current tab; its index moves it, so it slides when the tab changes. */}
      {activeIndex >= 0 && <span className="m-tab-lens" aria-hidden="true" style={{ "--m-tab-index":activeIndex }}/>}
      {MOBILE_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab];
        const isActive = tab === active;
        return (
          <a
            key={tab}
            className="m-tab"
            href={getRoutePath(tab, locale)}
            aria-current={isActive ? current : undefined}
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
