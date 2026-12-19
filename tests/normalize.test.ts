// Tests for normalizeWord(): matching must ignore case, extra whitespace and
// the invisible characters phone keyboards sometimes add.
import { describe, expect, it } from "vitest";
import { normalizeWord } from "@/lib/game/normalize";

describe("normalizeWord", () => {
  it("lowercases", () => {
    expect(normalizeWord("ASTUTE")).toBe("astute");
    expect(normalizeWord("AsTuTe")).toBe("astute");
  });

  it("trims surrounding whitespace (spaces, tabs, newlines)", () => {
    expect(normalizeWord("  astute  ")).toBe("astute");
    expect(normalizeWord("\tastute\n")).toBe("astute");
    expect(normalizeWord("astute\r")).toBe("astute"); // Windows line endings
  });

  it("collapses inner whitespace but does not glue words together", () => {
    expect(normalizeWord("as    tute")).toBe("as tute");
  });

  it("turns whitespace-only input into an empty string", () => {
    expect(normalizeWord("   ")).toBe("");
    expect(normalizeWord("")).toBe("");
  });

  it("removes invisible characters a phone keyboard or copy-paste can add", () => {
    expect(normalizeWord("soli\u200Bloquy")).toBe("soliloquy"); // zero-width space
    expect(normalizeWord("soli\u00ADloquy")).toBe("soliloquy"); // soft hyphen
    expect(normalizeWord("\uFEFFsoliloquy")).toBe("soliloquy"); // byte-order mark
    expect(normalizeWord("soliloquy\u200D\u2060")).toBe("soliloquy"); // joiners
    expect(normalizeWord("soliloquy\u200B ")).toBe("soliloquy");
  });

  it("turns full-width letters and ligatures into plain letters", () => {
    expect(normalizeWord("ＳＯＬＯ")).toBe("solo");
    expect(normalizeWord("\uFB01sh")).toBe("fish"); // the "fi" ligature
  });

  it("drops one trailing full stop (iPhones add one on a double space)", () => {
    expect(normalizeWord("soliloquy.")).toBe("soliloquy");
    expect(normalizeWord("Soliloquy. ")).toBe("soliloquy");
    expect(normalizeWord("soliloquy .")).toBe("soliloquy");
    expect(normalizeWord(".")).toBe("");
  });

  it("keeps other punctuation and inner spaces, so the validator still rejects them", () => {
    expect(normalizeWord("don't")).toBe("don't");
    expect(normalizeWord("e-mail")).toBe("e-mail");
    expect(normalizeWord("as tute")).toBe("as tute");
    expect(normalizeWord("so.lo")).toBe("so.lo");
  });
});
