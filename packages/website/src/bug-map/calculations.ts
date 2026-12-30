// Calculations of the bug map without side effects.

const MAX_ROWS = 100;
const DRAG_PX = 4;
const MAX_PIXEL_RATIO = 2;
const FEATURED_SIZE = 2;
const FOCUS_SIZE = 2.2;
const CUBE_SIZE = 0.0135;
const MIN_CUBE_PX = 3.6;

/**
 * On a map below 276 pixels, a label does not fit between its limits.
 */
export const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/**
 * How much nearer things look at this depth.
 */
export const getPerspective = (depth: number): number => 1 / (1 - depth * 0.5);

/**
 * How opaque the label of a bug at this depth is. A label in the back stays readable.
 */
export const getOpacity = (depth: number): number => 0.825 + depth * 0.175;

/**
 * Whether two labels have room beside or above each other.
 */
export const isApart = (left: number, top: number, otherLeft: number, otherTop: number): boolean =>
  Math.abs(otherTop - top) > 30 || Math.abs(otherLeft - left) > 116;

/**
 * The words of a query, in lower case.
 */
export const getTerms = (query: string): string[] => {
  const words = query.toLowerCase().split(/\s+/);
  return words.filter((word) => word !== "");
};
export const matchesTerms = (text: string, terms: string[]): boolean =>
  terms.every((term) => text.includes(term));

/**
 * How well the terms name a project, from 0 for the best. With several terms, a project that is
 * named exactly by one of them can rank behind others.
 */
export const getRank = (name: string, terms: string[]): number => {
  if (terms.length === 0 || name === terms.join(" ")) return 0;
  if (name.startsWith(terms[0])) return 1;
  return terms.some((term) => name.includes(term)) ? 2 : 3;
};
export const getStatus = (count: number, text: string, query: string): string => {
  if (count === 0) return `No bugs match “${query}”`;
  if (count > MAX_ROWS) return `First ${MAX_ROWS} of ${text} bugs`;
  return count === 1 ? "1 bug" : `${text} bugs`;
};

/**
 * The step that two opposite keys ask for.
 */
export const getStep = (plus: boolean, minus: boolean): number => (plus ? 1 : 0) - (minus ? 1 : 0);

/**
 * The row after or before the active one, around the ends of the list. No row is active at -1.
 */
export const getNextRow = (active: number, step: number, count: number): number =>
  active === -1 && step < 0 ? count - 1 : (active + step + count) % count;

interface Look {
  lit: number;
  size: number;
}

/**
 * How lit a bug should be, and how much larger than normal. The hovered bug stands out the most.
 */
export const getLook = (
  isHovered: boolean,
  isLit: boolean,
  isFeatured: boolean,
  isSearching: boolean,
): Look => {
  if (isHovered) return { lit: 1.6, size: FOCUS_SIZE };
  return {
    lit: isLit ? 1 : 0,
    size: isLit && isFeatured ? FEATURED_SIZE : isLit && isSearching ? 1.35 : 1,
  };
};

/**
 * Whether the pointer moved so far that a press is a drag and not a click.
 */
export const isDrag = (across: number, down: number): boolean =>
  Math.hypot(across, down) >= DRAG_PX;

/**
 * The size of the canvas in pixels of the screen, for a size on the page.
 */
export const getPixels = (size: number, ratio: number): number =>
  Math.round(size * Math.min(ratio, MAX_PIXEL_RATIO));

/**
 * The seconds since the previous frame. A long pause counts as a short one, so nothing jumps.
 */
export const getSeconds = (now: number, previous: number): number =>
  Math.min(0.05, Math.max(0, now - previous) / 1000);

/**
 * The share of the way to its target that something moves in this time.
 */
export const getShare = (seconds: number, speed: number): number => 1 - Math.exp(-seconds * speed);

/**
 * The size of a cube on a map of this scale. A cube never gets too small to see.
 */
export const getCubeSize = (scale: number): number => Math.max(CUBE_SIZE, MIN_CUBE_PX / scale);

interface Position {
  left: number;
  top: number;
}

/**
 * The index of the point that is closest to a place, or -1 if none is within reach.
 */
export const findClosest = (
  points: readonly Position[],
  left: number,
  top: number,
  reach: number,
): number => {
  let distance = reach;
  let closest = -1;
  for (let index = 0; index < points.length; index++) {
    const gap = Math.hypot(left - points[index].left, top - points[index].top);
    if (gap > distance) continue;
    closest = index;
    distance = gap;
  }
  return closest;
};
