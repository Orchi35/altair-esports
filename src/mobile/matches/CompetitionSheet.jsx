import { useEffect, useId, useRef } from "react";
import { COMPETITIONS } from "./competitionModel.js";

const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);
const PREVIOUS_KEYS = new Set(["ArrowUp", "ArrowLeft"]);

// A browser without modal dialogs gets the open attribute instead (CSS hides the closed sheet), so the
// sheet still opens and closes there and the screen never crashes on a missing method.
function showDialog(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function hideDialog(dialog) {
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

/**
 * Bottom sheet with the four competitions as radio rows. A native modal dialog, so focus stays
 * inside while it is open and Esc closes it. Choosing a row, Esc and a tap on the backdrop all
 * close it, and focus goes back to the picker button.
 */
export function CompetitionSheet({ open, locale, title, current, onSelect, onClose, returnFocusRef }) {
  const dialogRef = useRef(null);
  const optionRefs = useRef([]);
  const titleId = useId();
  const currentIndex = Math.max(0, COMPETITIONS.findIndex((competition) => competition.id === current));

  // Runs only when `open` changes. Choosing a row changes `current` while the sheet closes, and that
  // must not open it again; the row to focus is read from the markup instead.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const shown = dialog.hasAttribute("open");
    if (open && !shown) {
      showDialog(dialog);
      dialog.querySelector('[aria-checked="true"]')?.focus();
    } else if (!open && shown) {
      hideDialog(dialog);
    }
  }, [open]);

  // Reached from dismiss() and from the native close event (Esc). dialog.close() queues a close event
  // that arrives after dismiss() already ran, possibly after the sheet was opened again; handleNativeClose
  // ignores it then, so a late event cannot shut the reopened sheet.
  const handleClose = () => {
    onClose();
    returnFocusRef?.current?.focus();
  };

  const handleNativeClose = (event) => {
    if (event.currentTarget.hasAttribute("open")) return;
    handleClose();
  };

  // Close now and tell the screen in the same update, rather than waiting for the queued close event.
  const dismiss = () => {
    const dialog = dialogRef.current;
    if (!dialog?.hasAttribute("open")) return;
    hideDialog(dialog);
    handleClose();
  };

  // The dialog box has no padding of its own, so a click that lands on the dialog itself is on the backdrop.
  const handleClick = (event) => {
    if (event.target === event.currentTarget) dismiss();
  };

  // Native modal dialogs close on Esc by themselves; the fallback needs it done here.
  const handleDialogKeyDown = (event) => {
    if (event.key === "Escape" && typeof event.currentTarget.showModal !== "function") {
      event.preventDefault();
      dismiss();
    }
  };

  const choose = (id) => {
    onSelect(id);
    dismiss();
  };

  const handleKeyDown = (event) => {
    const focused = optionRefs.current.indexOf(document.activeElement);
    const from = focused >= 0 ? focused : currentIndex;
    const last = COMPETITIONS.length - 1;
    let next = null;
    if (NEXT_KEYS.has(event.key)) next = from === last ? 0 : from + 1;
    else if (PREVIOUS_KEYS.has(event.key)) next = from === 0 ? last : from - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    optionRefs.current[next]?.focus();
  };

  return (
    <dialog ref={dialogRef} className="m-sheet" aria-labelledby={titleId} onClose={handleNativeClose} onClick={handleClick} onKeyDown={handleDialogKeyDown}>
      <div className="m-sheet-body">
        <h2 className="m-kicker m-sheet-title" id={titleId}>{title}</h2>
        <div className="m-sheet-list" role="radiogroup" aria-labelledby={titleId} onKeyDown={handleKeyDown}>
          {COMPETITIONS.map((competition, index) => {
            const checked = index === currentIndex;
            return (
              <button
                key={competition.id}
                ref={(node) => { optionRefs.current[index] = node; }}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                className="m-sheet-option"
                onClick={() => choose(competition.id)}
              >
                <span className="m-sheet-label">{competition.label[locale] || competition.label.tr}</span>
                <span className="m-sheet-mark" aria-hidden="true"/>
              </button>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
