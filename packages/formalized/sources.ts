// What verify.ts reads from a model.

// Both patterns have two alternatives, for a name at the end of a line and one before other text.
const TLAPS =
  /^\s*EXTENDS[^\w\n](?:[^\n]*[^\w\n])?TLAPS$|^\s*EXTENDS[^\w\n](?:[^\n]*[^\w\n])?TLAPS\W/m;
const LEAN_AXIOM =
  /^\s*(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable|unsafe)\s+)*axiom$|^\s*(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable|unsafe)\s+)*axiom\W/m;

/**
 * Whether a TLA+ module extends TLAPS on the same line as EXTENDS.
 */
export const hasProofs = (source: string): boolean => TLAPS.test(source);

/**
 * Whether a line of a Lean file starts with an axiom.
 */
export const declaresAxiom = (source: string): boolean => LEAN_AXIOM.test(source);

/**
 * The configuration file of a TLA+ module.
 */
export const getConfigurationPath = (file: string): string => file.replace(/\.tla$/, ".cfg");
