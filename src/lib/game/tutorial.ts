// =============================================================================
// tutorial.ts — pure rules for the first-time tutorial ("/tutorial"): three
// fixed pairs (TUTORIAL_STEPS in config.ts) with Weld coaching each one.
//
//   step 0  C…t  super easy: Weld gives the word straight away ("Try cat")
//   step 1  S…e  any valid word of 5+ letters, so you see the confetti
//   step 2  B…d  5+ letters again
//   step 3       finished: "You're ready!"
//
// A valid word that's TOO SHORT for the step doesn't fail: you stay on the
// same pair, Weld nudges you ("only 4 letters, try 5 or more"), and the Hint
// button appears. Mistakes (not a word, wrong letters…) only warn, like the
// Daily Weld. There's no clock: it's for learning, calmly.
//
// WHY its own small engine (like the Daily Weld, not a GameMode): fixed
// pairs, a minimum length per step, hints and no timer would all be special
// cases inside gameReducer. Like every reducer here it's PURE: the page
// checks each word with the same validateAnswer as every mode, then sends
// SUBMIT_CORRECT or WARN.
//
// shouldOfferTutorial decides who sees the home page's tutorial pop-up.
// =============================================================================

import { TUTORIAL_STEPS } from "./config";
import type { LetterPair, Warning } from "./types";

/** One step of the tutorial: its pair, a hint word, and the shortest word that passes. */
export interface TutorialStep {
  pair: LetterPair;
  hint: string;
  minLetters: number;
}

/** The steps, from config ("ct" -> { start: "c", end: "t" }). */
export const TUTORIAL: readonly TutorialStep[] = TUTORIAL_STEPS.map(({ pair, hint, minLetters }) => ({
  pair: { start: pair[0], end: pair[1] },
  hint,
  minLetters,
}));

export interface TutorialState {
  step: number; // 0, 1, 2 = playing that step; TUTORIAL.length = finished
  words: string[]; // the accepted words, one per finished step
  shortTries: number; // valid but too-short words on THIS step
  hintShown: boolean; // the hint word is on screen (step 0 starts with it)
  nudge: { word: string } | null; // the last too-short word, for "only 4 letters…"
  warning: Warning | null; // the latest mistake (shown under the answer box)
  warningCount: number; // goes up on every mistake, so the box shakes EVERY time (a nudge never shakes: it was a good word)
}

export type TutorialAction =
  | { type: "SUBMIT_CORRECT"; word: string } // a valid word for the current pair
  | { type: "WARN"; warning: Warning } // a mistake: same pair
  | { type: "SHOW_HINT" } // reveal the hint word (once it's allowed: see canShowHint)
  | { type: "RESET" }; // back to the start

/** The very start: step 0, with its word already suggested. */
export const initialTutorialState: TutorialState = {
  step: 0,
  words: [],
  shortTries: 0,
  hintShown: true,
  nudge: null,
  warning: null,
  warningCount: 0,
};

/** The step being played, or null once finished. */
export function currentStep(state: TutorialState): TutorialStep | null {
  return TUTORIAL[state.step] ?? null;
}

export function isFinished(state: TutorialState): boolean {
  return state.step >= TUTORIAL.length;
}

/** The Hint button shows once a too-short word was typed (step 0 shows its hint anyway). */
export function canShowHint(state: TutorialState): boolean {
  return !isFinished(state) && !state.hintShown && state.shortTries > 0;
}

export function tutorialReducer(state: TutorialState, action: TutorialAction): TutorialState {
  if (action.type === "RESET") return initialTutorialState;
  const step = currentStep(state);
  if (!step) return state; // finished: nothing else happens

  switch (action.type) {
    case "SUBMIT_CORRECT":
      if (action.word.length < step.minLetters) {
        // A good word, just too short for this step: stay, nudge, offer the hint.
        return {
          ...state,
          shortTries: state.shortTries + 1,
          nudge: { word: action.word },
          warning: null,
        };
      }
      return {
        ...state,
        step: state.step + 1,
        words: [...state.words, action.word],
        shortTries: 0,
        hintShown: false, // the next steps make you find your own word first
        nudge: null,
        warning: null,
      };
    case "WARN":
      return { ...state, warning: action.warning, nudge: null, warningCount: state.warningCount + 1 };
    case "SHOW_HINT":
      return canShowHint(state) ? { ...state, hintShown: true } : state;
  }
}

/**
 * Should the home page offer the tutorial? Only to true first-timers: never
 * once it's been finished or skipped (`seen`), and never to someone who has
 * already played (saved stats or a Daily Weld result), so regulars aren't
 * nagged. Anyone can still open it from the home page's questions.
 */
export function shouldOfferTutorial({ seen, hasPlayed }: { seen: boolean; hasPlayed: boolean }): boolean {
  return !seen && !hasPlayed;
}
