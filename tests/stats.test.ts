// Tests for the Stats page rules (no browser or storage needed): recording
// games, the day streak, the "Word lengths" chart rows, and loading saved
// data safely. Days are plain "YYYY-MM-DD" strings, so we can pretend it's
// any day we like.
import { describe, expect, it } from "vitest";
import { GAME_MODES } from "@/lib/game/modes";
import {
  type FinishedGame,
  STATS_TABS,
  type StatsBook,
  averageLength,
  emptyModeStats,
  emptyStats,
  hasLengths,
  lengthRows,
  parseStats,
  previousDay,
  recordGame,
  serializeStats,
  skippedPairs,
  streakFor,
  toDayKey,
} from "@/lib/game/stats";

/** A finished game with sensible defaults (unless given, every word has 4 letters). */
const game = (over: Partial<FinishedGame> = {}): FinishedGame => ({
  mode: 10,
  words: over.lengths?.length ?? 3,
  skipped: 0,
  day: "2026-12-09",
  lengths: Array(over.words ?? over.lengths?.length ?? 3).fill(4),
  ...over,
});

/** Record several games, one after another. */
const play = (...games: FinishedGame[]): StatsBook => games.reduce(recordGame, emptyStats());

describe("tabs", () => {
  it("every game mode has its own tab, plus 'all'", () => {
    for (const mode of GAME_MODES) expect(STATS_TABS).toContain(mode);
    expect(STATS_TABS[0]).toBe("all");
  });
});

describe("days", () => {
  it("builds day strings with padding", () => {
    expect(toDayKey(2026, 3, 7)).toBe("2026-03-07");
  });

  it("finds the day before, across months, years and leap years", () => {
    expect(previousDay("2026-12-09")).toBe("2026-12-08");
    expect(previousDay("2026-03-01")).toBe("2026-02-28");
    expect(previousDay("2028-03-01")).toBe("2028-02-29"); // leap year
    expect(previousDay("2027-01-01")).toBe("2026-12-31");
  });
});

describe("skippedPairs", () => {
  it("counts pairs shown before the current one that weren't answered", () => {
    expect(skippedPairs({ pairsShown: 5, usedWords: ["able", "acne", "ache"] })).toBe(2);
  });

  it("is 0 when every shown pair was answered (Survival)", () => {
    expect(skippedPairs({ pairsShown: 2, usedWords: ["able", "acne"] })).toBe(0);
  });

  it("doesn't count pairs that cost a Survival life as skipped", () => {
    expect(skippedPairs({ pairsShown: 3, usedWords: ["able", "acne"], livesLost: 1 })).toBe(0);
  });
});

describe("recordGame", () => {
  it("adds the game to its mode's tab and to 'all'", () => {
    const book = play(game({ mode: "sprint", words: 4, skipped: 2 }), game({ mode: 10, words: 1 }));
    expect(book.sprint).toMatchObject({ played: 1, skipped: 2, totalWords: 4, mostWords: 4, lastWords: 4 });
    expect(book[10]).toMatchObject({ played: 1, skipped: 0, totalWords: 1, lastWords: 1 });
    expect(book.all).toMatchObject({ played: 2, skipped: 2, totalWords: 5, mostWords: 4, lastWords: 1 });
    expect(book[5].played).toBe(0);
  });

  it("counts games per number of words", () => {
    const book = play(game({ words: 0 }), game({ words: 3 }), game({ words: 3 }));
    expect(book[10].wordsHistogram).toEqual({ 0: 1, 3: 2 });
  });

  it("leaves the old book untouched", () => {
    const before = emptyStats();
    recordGame(before, game());
    expect(before).toEqual(emptyStats());
  });
});

describe("day streak", () => {
  it("starts at 1 on the first game", () => {
    expect(play(game()).all).toMatchObject({ currentStreak: 1, bestStreak: 1, lastDay: "2026-12-09" });
  });

  it("doesn't grow when you play twice on the same day", () => {
    expect(play(game(), game()).all.currentStreak).toBe(1);
  });

  it("grows by one on the next day, even across a month end", () => {
    const book = play(game({ day: "2026-11-30" }), game({ day: "2026-12-01" }), game({ day: "2026-12-02" }));
    expect(book.all).toMatchObject({ currentStreak: 3, bestStreak: 3 });
  });

  it("starts over after a missed day, but keeps the best", () => {
    const book = play(game({ day: "2026-12-01" }), game({ day: "2026-12-02" }), game({ day: "2026-12-04" }));
    expect(book.all).toMatchObject({ currentStreak: 1, bestStreak: 2 });
  });

  it("is kept per mode: 'all' counts any mode, a mode only its own days", () => {
    const book = play(game({ mode: 10, day: "2026-12-01" }), game({ mode: 5, day: "2026-12-02" }));
    expect(book.all.currentStreak).toBe(2);
    expect(book[10].currentStreak).toBe(1);
    expect(book[5].currentStreak).toBe(1);
  });

  it("ignores a day earlier than the last one (clock went back)", () => {
    const book = play(game({ day: "2026-12-09" }), game({ day: "2026-12-05" }));
    expect(book.all).toMatchObject({ currentStreak: 1, lastDay: "2026-12-09", played: 2 });
  });
});

describe("streakFor", () => {
  const stats = play(game({ day: "2026-12-08" }), game({ day: "2026-12-09" })).all;

  it("shows the streak if you played today or yesterday", () => {
    expect(streakFor(stats, "2026-12-09")).toBe(2);
    expect(streakFor(stats, "2026-12-10")).toBe(2);
  });

  it("drops to 0 once a whole day was missed", () => {
    expect(streakFor(stats, "2026-12-11")).toBe(0);
  });

  it("is 0 with no games", () => {
    expect(streakFor(emptyModeStats(), "2026-12-09")).toBe(0);
  });
});

describe("word lengths", () => {
  it("averages letters per word, across games", () => {
    const stats = play(game({ lengths: [3, 4] }), game({ lengths: [5, 8] })).all;
    expect(averageLength(stats)).toBe(5);
    expect(stats.longestWord).toBe(8);
  });

  it("counts each mode's words in its own tab and in 'all'", () => {
    const book = play(game({ mode: "zen", lengths: [9] }), game({ mode: 5, lengths: [4] }));
    expect(book.zen.longestWord).toBe(9);
    expect(book[5].longestWord).toBe(4);
    expect(book.all.longestWord).toBe(9);
    expect(averageLength(book.all)).toBe(6.5);
  });

  it("is empty with no words", () => {
    expect(averageLength(emptyModeStats())).toBe(0);
    expect(hasLengths(emptyModeStats())).toBe(false);
    expect(hasLengths(play(game({ lengths: [] })).all)).toBe(false);
  });

  it("groups words into the chart rows, most letters first, the last row open-ended", () => {
    const stats = play(game({ lengths: [3, 3, 8, 9] }), game({ lengths: [4, 12] })).all;
    expect(lengthRows(stats, [3, 4, 8, 10])).toEqual([
      { label: "10+", count: 1, isLast: true }, // the last game's longest word: 12
      { label: "8–9", count: 2, isLast: false },
      { label: "4–7", count: 1, isLast: false },
      { label: "3", count: 2, isLast: false },
    ]);
  });

  it("highlights nothing when the last game found no words", () => {
    const stats = play(game({ lengths: [6] }), game({ lengths: [] })).all;
    expect(lengthRows(stats).some((row) => row.isLast)).toBe(false);
    expect(stats.longestWord).toBe(6); // the record stays
  });
});

describe("saving and loading", () => {
  it("round-trips through JSON", () => {
    const book = play(game({ mode: "sprint", words: 4, skipped: 1 }), game({ mode: "zen", words: 7 }));
    expect(parseStats(serializeStats(book))).toEqual(book);
  });

  it("saves Sprint under a key that includes the clock length", () => {
    expect(Object.keys(JSON.parse(serializeStats(emptyStats())))).toContain("sprint-60s");
  });

  it("loads stats saved before word lengths were kept (lengths start empty)", () => {
    const old = play(game({ mode: 5 }), game({ mode: 5, day: "2026-12-10" }))[5];
    const { lengthHistogram, totalLetters, longestWord, lastLongest, ...saved } = old;
    void [lengthHistogram, totalLetters, longestWord, lastLongest];
    const book = parseStats(JSON.stringify({ 5: saved }));
    expect(book[5].played).toBe(2);
    expect(book[5].currentStreak).toBe(2);
    expect(hasLengths(book[5])).toBe(false);
    expect(book[5].longestWord).toBe(0);
  });

  it("keeps the rest of a tab whose length data is broken", () => {
    const good = play(game({ lengths: [5, 6] })).all;
    const book = parseStats(JSON.stringify({ all: { ...good, lengthHistogram: { 5: -1 } } }));
    expect(book.all.played).toBe(1);
    expect(hasLengths(book.all)).toBe(false);
  });

  it("returns empty stats for missing or broken data", () => {
    expect(parseStats(null)).toEqual(emptyStats());
    expect(parseStats("not json")).toEqual(emptyStats());
    expect(parseStats("42")).toEqual(emptyStats());
  });

  it("drops a broken tab but keeps the good ones", () => {
    const good = play(game({ mode: 5 })).all;
    const raw = JSON.stringify({ all: good, 10: { played: -1 }, 5: { ...good, lastDay: "yesterday" } });
    const book = parseStats(raw);
    expect(book.all).toEqual(good);
    expect(book[10]).toEqual(emptyModeStats());
    expect(book[5]).toEqual(emptyModeStats());
  });
});

