// Calculations of the bug map without side effects. VerifyScript checks their contracts, see VERIFYSCRIPT.md.

const MAX_ROWS = 100;
const DRAG_PX = 4;
const MAX_PIXEL_RATIO = 2;
const FEATURED_SIZE = 2;
const FOCUS_SIZE = 2.2;
const CUBE_SIZE = 0.0135;
const MIN_CUBE_PX = 3.6;

/**
 * On a map below 276 pixels, a label does not fit between its limits.
 * @requires low <= high && !Number.isNaN(value)
 * @ensures range: low <= result && result <= high
 * @ensures kept: !(low <= value && value <= high) || result === value
 */
export const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/**
 * How much nearer things look at this depth.
 * @requires depth >= -1.1 && depth <= 1.1
 * @ensures nearer: depth < 0 || result >= 1
 * @ensures center: depth !== 0 || result === 1
 */
export const getPerspective = (depth: number): number => 1 / (1 - depth * 0.5);

/**
 * How opaque the label of a bug at this depth is. A label in the back stays readable.
 * @requires depth >= -1.1 && depth <= 1.1
 * @ensures range: result > 0.6 && result < 1.1
 * @ensures front: !(depth >= 0.5) || result > 0.9
 * @ensures back: !(depth <= -0.5) || result < 0.75
 */
export const getOpacity = (depth: number): number => 0.825 + depth * 0.175;

/**
 * Whether two labels have room beside or above each other.
 * @requires !Number.isNaN(left) && !Number.isNaN(top) && !Number.isNaN(otherLeft) && !Number.isNaN(otherTop)
 * @ensures same: left !== otherLeft || top !== otherTop || !result
 * @ensures below: !(otherTop - top > 30) || result
 * @ensures beside: !(otherLeft - left > 116) || result
 */
export const isApart = (left: number, top: number, otherLeft: number, otherTop: number): boolean =>
  Math.abs(otherTop - top) > 30 || Math.abs(otherLeft - left) > 116;

/**
 * The words of a query, in lower case.
 * @ensures words: result.every((term) => term !== "")
 */
export const getTerms = (query: string): string[] => {
  const words = query.toLowerCase().split(/\s+/);
  return words.filter((word) => word !== "");
};

/**
 * @ensures every: result === terms.every((term) => text.includes(term))
 */
export const matchesTerms = (text: string, terms: string[]): boolean =>
  terms.every((term) => text.includes(term));

/**
 * How well the terms name a project, from 0 for the best. With several terms, a project that is
 * named exactly by one of them can rank behind others.
 * @ensures range: result === 0 || result === 1 || result === 2 || result === 3
 * @ensures best: result !== 0 || terms.length !== 1 || name === terms[0]
 * @ensures named: terms.length !== 1 || terms[0] !== name || result === 0
 * @ensures contained: !terms.some((term) => name.includes(term)) || result <= 2
 * @ensures other: result !== 3 || terms.every((term) => !name.includes(term))
 */
export const getRank = (name: string, terms: string[]): number => {
  if (terms.length === 0 || name === terms.join(" ")) return 0;
  if (name.startsWith(terms[0])) return 1;
  return terms.some((term) => name.includes(term)) ? 2 : 3;
};

/**
 * @ensures none: count !== 0 || result.startsWith("No bugs match") && result.includes(query)
 * @ensures one: count !== 1 || result === "1 bug"
 * @ensures all: !(count > 1 && count <= 100) || result.startsWith(text)
 * @ensures first: !(count > 100) || result.startsWith("First 100 of ")
 */
export const getStatus = (count: number, text: string, query: string): string => {
  if (count === 0) return `No bugs match “${query}”`;
  if (count > MAX_ROWS) return `First ${MAX_ROWS} of ${text} bugs`;
  return count === 1 ? "1 bug" : `${text} bugs`;
};

/**
 * The step that two opposite keys ask for.
 * @ensures both: plus !== minus || result === 0
 * @ensures forward: !plus || minus || result === 1
 * @ensures back: plus || !minus || result === -1
 */
export const getStep = (plus: boolean, minus: boolean): number => (plus ? 1 : 0) - (minus ? 1 : 0);

/**
 * The row after or before the active one, around the ends of the list. No row is active at -1.
 * @numeric int
 * @requires count > 0 && count <= 100
 * @requires active >= -1 && active < count
 * @requires step === 1 || step === -1
 * @ensures range: result >= 0 && result < count
 * @ensures next: step !== 1 || result === (active === count - 1 ? 0 : active + 1)
 * @ensures previous: step !== -1 || result === (active <= 0 ? count - 1 : active - 1)
 */
export const getNextRow = (active: number, step: number, count: number): number =>
  active === -1 && step < 0 ? count - 1 : (active + step + count) % count;

interface Look {
  lit: number;
  size: number;
}

/**
 * How lit a bug should be, and how much larger than normal. The hovered bug stands out the most.
 * @ensures hovered: !isHovered || result.lit === 1.6 && result.size === 2.2
 * @ensures hidden: isHovered || isLit || result.lit === 0 && result.size === 1
 * @ensures shown: isHovered || !isLit || result.lit === 1 && result.size >= 1 && result.size < 2.2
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
 * @requires Number.isFinite(across) && Number.isFinite(down)
 * @ensures still: across !== 0 || down !== 0 || !result
 */
export const isDrag = (across: number, down: number): boolean =>
  Math.hypot(across, down) >= DRAG_PX;

/**
 * The size of the canvas in pixels of the screen, for a size on the page.
 * @requires size >= 1 && size <= 100000 && ratio > 0 && ratio <= 8
 * @ensures range: result >= 0
 * @ensures sharp: ratio < 2 || result >= size
 */
export const getPixels = (size: number, ratio: number): number =>
  Math.round(size * Math.min(ratio, MAX_PIXEL_RATIO));

/**
 * The seconds since the previous frame. A long pause counts as a short one, so nothing jumps.
 * @requires Number.isFinite(now) && Number.isFinite(previous) && now - previous < 1e9
 * @ensures range: result >= 0 && result <= 0.05
 * @ensures back: now > previous || result === 0
 */
export const getSeconds = (now: number, previous: number): number =>
  Math.min(0.05, Math.max(0, now - previous) / 1000);

/**
 * The share of the way to its target that something moves in this time.
 * @requires seconds >= 0 && seconds <= 0.05 && speed > 0 && speed <= 12
 * @ensures range: result >= 0 && result <= 1
 * @ensures still: seconds !== 0 || result === 0
 */
export const getShare = (seconds: number, speed: number): number => 1 - Math.exp(-seconds * speed);

/**
 * The size of a cube on a map of this scale. A cube never gets too small to see.
 * @requires scale > 0
 * @ensures smallest: result >= 0.0135
 * @ensures visible: !(scale <= 100) || result >= 0.035
 */
export const getCubeSize = (scale: number): number => Math.max(CUBE_SIZE, MIN_CUBE_PX / scale);

interface Position {
  left: number;
  top: number;
}

/**
 * The index of the point that is closest to a place, or -1 if none is within reach.
 * @requires Number.isFinite(left) && Number.isFinite(top) && Number.isFinite(reach)
 * @requires points.every((point) => Number.isFinite(point.left) && Number.isFinite(point.top))
 * @ensures range: result >= -1 && result < points.length
 * @ensures none: points.length > 0 || result === -1
 */
export const findClosest = (
  points: readonly Position[],
  left: number,
  top: number,
  reach: number,
): number => {
  let distance = reach;
  let closest = -1;
  /**
   * @invariant index >= 0 && index <= points.length
   * @invariant closest >= -1 && closest < index
   */
  for (let index = 0; index < points.length; index++) {
    const gap = Math.hypot(left - points[index].left, top - points[index].top);
    if (gap > distance) continue;
    closest = index;
    distance = gap;
  }
  return closest;
};
