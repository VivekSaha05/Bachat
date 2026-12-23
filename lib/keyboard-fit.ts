/** Smaller changes than this are browser bars coming and going, not a keyboard. */
const SMALLEST_KEYBOARD = 120;

/** Room kept around a field that is scrolled into view, for its label and error. */
const ROOM = 36;

export interface VisibleArea {
  height: number;
  /** How far the phone has moved the page up to show a field. */
  offsetTop: number;
  /** Pinch zoom: 1 is none. */
  scale: number;
}

export interface KeyboardFit {
  /** How much of the bottom of the page the keyboard covers. */
  covered: number;
  /** How much of the top of the page has moved out of sight. */
  shifted: number;
}

/** What an on-screen keyboard hides of a page `pageHeight` tall, or null when there is no keyboard. */
export function keyboardFit(pageHeight: number, visible: VisibleArea): KeyboardFit | null {
  if (visible.scale > 1.01) return null;
  const hidden = pageHeight - visible.height;
  if (hidden < SMALLEST_KEYBOARD) return null;
  const shifted = Math.min(Math.max(visible.offsetTop, 0), hidden);
  return { covered: Math.round(hidden - shifted), shifted: Math.round(shifted) };
}

interface Edges {
  top: number;
  bottom: number;
}

/** How far to scroll `area` so `field` can be seen in it. */
export function scrollToShow(area: Edges, field: Edges): number {
  if (field.top - ROOM < area.top) return field.top - ROOM - area.top;
  return Math.max(0, Math.min(field.bottom + ROOM - area.bottom, field.top - ROOM - area.top));
}
