// A soft keyboard shrinks the visual viewport but not the layout viewport.
export const KEYBOARD_THRESHOLD = 150;

export function isKeyboardOpen(viewportHeight, layoutHeight) {
  return layoutHeight - viewportHeight > KEYBOARD_THRESHOLD;
}
