import type { Place } from "./scene";

const PIECES_PER_LEG = 60;
const LEG_SECONDS = 1.9;
// The share of each leg that the light waits at a bug before it shoots off to the next.
const WAIT = 0.45;
const START_SECONDS = 1.4;

/**
 * How far the light is on its way to the next bug, after it waited at this one.
 * @requires amount >= 0 && amount < 1
 * @ensures waits: amount > 0.45 || result === 0
 * @ensures range: result >= 0 && result <= 1
 */
const getProgress = (amount: number): number =>
  Math.pow(Math.max(0, (amount - WAIT) / (1 - WAIT)), 1.7);

/**
 * How bright the light is. It fades in after the start.
 * @requires clock >= 0 && clock < 1e9
 * @ensures range: result >= 0 && result <= 1
 * @ensures dark: clock > 1.4 || result === 0
 * @ensures full: clock < 2 || result === 1
 */
const getPower = (clock: number): number => Math.min(1, Math.max(0, clock - START_SECONDS) * 2);

const getCurve = (before: number, from: number, to: number, after: number, amount: number) =>
  0.5 *
  (2 * from +
    (to - before) * amount +
    (2 * before - 5 * from + 4 * to - after) * amount ** 2 +
    (3 * from - before - 3 * to + after) * amount ** 3);

// A light that travels a loop through these places, and stops at each one.
export const createLight = (stops: Place[]) => {
  const route = stops.flatMap((from, leg) => {
    const before = stops[(leg - 1 + stops.length) % stops.length];
    const to = stops[(leg + 1) % stops.length];
    const after = stops[(leg + 2) % stops.length];
    return Array.from({ length: PIECES_PER_LEG }, (_piece, index): Place => {
      const amount = index / PIECES_PER_LEG;
      const [across, down, depth] = from.map((value, axis) =>
        getCurve(before[axis], value, to[axis], after[axis], amount),
      );
      return [across, down, depth];
    });
  });

  const getLight = (clock: number) => {
    const time = Math.max(0, clock - START_SECONDS) / LEG_SECONDS;
    const leg = Math.floor(time);
    const amount = time - leg;
    const moved = getProgress(amount);
    const at = ((leg % stops.length) + moved) * PIECES_PER_LEG;
    const piece = Math.floor(at);
    const from = route[piece % route.length];
    const to = route[(piece + 1) % route.length];
    const [across, down, depth] = from.map(
      (value, axis) => value + (to[axis] - value) * (at - piece),
    );
    const place: Place = [across, down, depth];
    return {
      head: { place, at, power: getPower(clock) },
      ripple: { place: stops[leg % stops.length], age: amount * LEG_SECONDS },
    };
  };

  return { route, getLight };
};
