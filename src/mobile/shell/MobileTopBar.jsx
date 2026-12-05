import { getRoutePath } from "../../app/routes.js";
import { BackIcon } from "./MobileIcons.jsx";

export function MobileTopBar({ title, backHref, locale, copy }) {
  return (
    <header className="m-topbar">
      {backHref ? (
        <a className="m-back" href={backHref} aria-label={copy.back}><BackIcon/></a>
      ) : (
        <a className="m-mark" href={getRoutePath("home", locale)} aria-label="ALTAIR eSports">
          <img src="/logo-ui.png" alt="" width="28" height="28" decoding="async"/>
          {title ? null : <span aria-hidden="true">ALTAIR</span>}
        </a>
      )}
      {title ? <p className="m-topbar-title">{title}</p> : null}
    </header>
  );
}
