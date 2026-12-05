import { useEffect, useId, useRef } from "react";
import { COMPETITIONS } from "./competitionModel.js";

const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);
const PREVIOUS_KEYS = new Set(["ArrowUp", "ArrowLeft"]);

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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      optionRefs.current[currentIndex]?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, currentIndex]);

  const handleClose = () => {
    onClose();
    returnFocusRef?.current?.focus();
  };

  // The dialog box has no padding of its own, so a click that lands on the dialog itself is on the backdrop.
  const handleClick = (event) => {
    if (event.target === event.currentTarget) dialogRef.current?.close();
  };

  const choose = (id) => {
    onSelect(id);
    dialogRef.current?.close();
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
    <dialog ref={dialogRef} className="m-sheet" aria-labelledby={titleId} onClose={handleClose} onClick={handleClick}>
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
