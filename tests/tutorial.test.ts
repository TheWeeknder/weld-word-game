// Tests for the first-time tutorial: three fixed pairs, the first and last
// with their word suggested (the last a very long one); steps 2 and 3 need 5+
// letters (a shorter good word stays on the pair, nudges, and unlocks the
// hint); after the last word a "Good job!" pause waits for FINISH; mistakes
// only warn; the hint words are real and long enough; and only true
// first-timers are offered it.
import { describe, expect, it } from "vitest";
import { celebrationFor } from "@/lib/game/celebration";
import {
  TUTORIAL,
  type TutorialAction,
  type TutorialState,
  allPairsDone,
  canShowHint,
  currentStep,
  initialTutorialState,
  isFinished,
  shouldOfferTutorial,
  tutorialReducer,
} from "@/lib/game/tutorial";
import { validateAnswer } from "@/lib/game/validator";
import { readLocalWordData } from "@/lib/node/readLocalWordData";

const words = readLocalWordData();
const run = (...actions: TutorialAction[]): TutorialState => actions.reduce(tutorialReducer, initialTutorialState);
const word = (w: string): TutorialAction => ({ type: "SUBMIT_CORRECT", word: w });

describe("the tutorial", () => {
  it("starts on C…t with its word already suggested", () => {
    expect(currentStep(initialTutorialState)?.pair).toEqual({ start: "c", end: "t" });
    expect(initialTutorialState.hintShown).toBe(true);
  });

  it("step 1 accepts a short word like cat", () => {
    const state = run(word("cat"));
    expect(state.step).toBe(1);
    expect(state.words).toEqual(["cat"]);
    expect(state.hintShown).toBe(false); // find your own word next
  });

  it("a good word that's too short stays on the pair, nudges, and unlocks the hint", () => {
    const state = run(word("cat"), word("sale"));
    expect(state.step).toBe(1);
    expect(state.words).toEqual(["cat"]);
    expect(state.nudge).toEqual({ word: "sale" });
    expect(state.shortTries).toBe(1);
    expect(canShowHint(state)).toBe(true);
    expect(tutorialReducer(state, { type: "SHOW_HINT" }).hintShown).toBe(true);
  });

  it("the hint can't be opened before a short try", () => {
    const state = run(word("cat"));
    expect(canShowHint(state)).toBe(false);
    expect(tutorialReducer(state, { type: "SHOW_HINT" })).toBe(state);
  });

  it("step 3 suggests brokenhearted straight away, for the biggest confetti", () => {
    const state = run(word("cat"), word("smile"));
    expect(currentStep(state)?.hint).toBe("brokenhearted");
    expect(state.hintShown).toBe(true);
    expect(canShowHint(state)).toBe(false); // already on screen
    expect(celebrationFor("brokenhearted")?.sticker).toBe(true);
  });

  it("any 5+ letter word still passes step 3", () => {
    expect(allPairsDone(run(word("cat"), word("smile"), word("board")))).toBe(true);
  });

  it("5+ letters moves on (with confetti); after three steps a Good job pause waits for FINISH", () => {
    const paused = run(word("cat"), word("smile"), word("brokenhearted"));
    expect(allPairsDone(paused)).toBe(true);
    expect(isFinished(paused)).toBe(false); // the confetti gets to play first
    expect(currentStep(paused)).toBeNull();
    expect(paused.words).toEqual(["cat", "smile", "brokenhearted"]);
    expect(celebrationFor("smile")).not.toBeNull();
    expect(tutorialReducer(paused, word("bread"))).toBe(paused); // no more words
    expect(canShowHint(paused)).toBe(false);

    const finished = tutorialReducer(paused, { type: "FINISH" });
    expect(isFinished(finished)).toBe(true);
    expect(tutorialReducer(finished, { type: "FINISH" })).toBe(finished);
  });

  it("FINISH does nothing before every pair is done", () => {
    const state = run(word("cat"));
    expect(tutorialReducer(state, { type: "FINISH" })).toBe(state);
  });

  it("a mistake only warns and shakes the box; a too-short good word never shakes it", () => {
    const warned = run(word("cat"), { type: "WARN", warning: { reason: "NOT_A_WORD", word: "sxe" } });
    expect(warned.step).toBe(1);
    expect(warned.warning?.word).toBe("sxe");
    expect(warned.warningCount).toBe(1);
    const nudged = tutorialReducer(warned, word("sale"));
    expect(nudged.warningCount).toBe(1);
    expect(nudged.warning).toBeNull(); // the mistake's message is replaced by the nudge
  });

  it("RESET starts over", () => {
    expect(run(word("cat"), word("smile"), { type: "RESET" })).toEqual(initialTutorialState);
  });

  it("every hint is a real word for its pair, long enough for its step", () => {
    for (const step of TUTORIAL) {
      const result = validateAnswer({ input: step.hint, pair: step.pair, validation: words.validation, usedWords: [] });
      expect(result.ok, step.hint).toBe(true);
      expect(step.hint.length).toBeGreaterThanOrEqual(step.minLetters);
    }
  });

  it("steps 2 and 3 ask for words long enough to celebrate", () => {
    for (const step of TUTORIAL.slice(1)) {
      expect(celebrationFor("x".repeat(step.minLetters))).not.toBeNull();
    }
  });
});

describe("shouldOfferTutorial", () => {
  it("only offers it to true first-timers", () => {
    expect(shouldOfferTutorial({ seen: false, hasPlayed: false })).toBe(true);
    expect(shouldOfferTutorial({ seen: true, hasPlayed: false })).toBe(false);
    expect(shouldOfferTutorial({ seen: false, hasPlayed: true })).toBe(false);
    expect(shouldOfferTutorial({ seen: true, hasPlayed: true })).toBe(false);
  });
});
