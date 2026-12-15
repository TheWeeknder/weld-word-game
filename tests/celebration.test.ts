// Tests for the confetti rule: words of 5+ letters get a burst, longer words
// a bigger one (5–6 small, 7–8 medium, 9+ big with a sticker), and short
// words or skipped pairs get none.
import { describe, expect, it } from "vitest";
import { CELEBRATION_LEVELS } from "@/lib/game/config";
import { celebrationFor } from "@/lib/game/celebration";

const [small, medium, big] = CELEBRATION_LEVELS;

describe("celebrationFor", () => {
  it("no confetti for short words or a skip", () => {
    expect(celebrationFor("cat")).toBeNull();
    expect(celebrationFor("cart")).toBeNull();
    expect(celebrationFor(null)).toBeNull();
  });

  it("5–6 letters: a small burst", () => {
    expect(celebrationFor("chart")).toBe(small);
    expect(celebrationFor("carpet")).toBe(small);
  });

  it("7–8 letters: a medium burst", () => {
    expect(celebrationFor("cabinet")).toBe(medium);
    expect(celebrationFor("calamity")).toBe(medium);
  });

  it("9+ letters: the big burst with the sticker", () => {
    expect(celebrationFor("chocolate")).toBe(big);
    expect(celebrationFor("characteristic")).toBe(big);
    expect(big.sticker).toBe(true);
  });

  it("longer words never get fewer pieces", () => {
    for (let i = 1; i < CELEBRATION_LEVELS.length; i++) {
      expect(CELEBRATION_LEVELS[i].minLetters).toBeGreaterThan(CELEBRATION_LEVELS[i - 1].minLetters);
      expect(CELEBRATION_LEVELS[i].pieces).toBeGreaterThan(CELEBRATION_LEVELS[i - 1].pieces);
    }
  });
});
