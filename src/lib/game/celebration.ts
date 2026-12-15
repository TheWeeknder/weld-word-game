// =============================================================================
// celebration.ts — which words get confetti, and how much.
//
// THE RULE: every accepted word of 5 letters or more gets a confetti burst
// from the letter tiles, and longer words get a bigger one (the levels are
// CELEBRATION_LEVELS in config.ts): 5–6 letters small, 7–8 medium, 9+ big
// with a "Great weld!" sticker. It nudges players toward longer words: they
// can see the difference.
//
// WHY here and not in the component: it's a game rule (which words count as
// "long"), so it lives with the other pure rules and has its own tests. The
// drawing and the animation are in components/Confetti.tsx.
// =============================================================================

import { CELEBRATION_LEVELS } from "./config";

/** How big a word's celebration is (one of CELEBRATION_LEVELS). */
export type CelebrationLevel = (typeof CELEBRATION_LEVELS)[number];

/**
 * The biggest celebration `word` reaches, or null for no confetti: a word
 * shorter than the smallest level, or no word at all (a skipped pair).
 */
export function celebrationFor(word: string | null): CelebrationLevel | null {
  if (word === null) return null;
  let level: CelebrationLevel | null = null;
  for (const candidate of CELEBRATION_LEVELS) {
    if (word.length >= candidate.minLetters) level = candidate;
  }
  return level;
}
