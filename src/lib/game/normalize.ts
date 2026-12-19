// =============================================================================
// normalize.ts — turn messy user/file text into one clean, comparable form.
//
// WHY: "  Astute ", "ASTUTE" and "astute" should all count as the same word.
// If every word (from the dictionary AND from the player) passes through this
// one function, comparisons are always apples-to-apples.
//
// PHONE KEYBOARDS can also add characters you can't see: a zero-width space
// from predictive text, a soft hyphen, a full-width "ｓ" from some Asian
// keyboards, or a "." when you tap the space bar twice (iPhones do this).
// The word then LOOKS right on screen but isn't letter-for-letter the same,
// so the game would say "isn't in the dictionary" for a correct spelling.
// We clean those up here too, so a real word is never rejected because of them.
// (The word lists are plain a–z, so this changes nothing in the dictionary.)
// =============================================================================

/**
 * Invisible "format" characters that keyboards or copy-paste sometimes add:
 * soft hyphen, zero-width space / non-joiner / joiner, word joiner, and the
 * byte-order mark. They have no width, so the player can't see them.
 */
const INVISIBLE = /[\u00AD\u200B-\u200D\u2060\uFEFF]/g;

/**
 * Clean a word so it can be compared: fold look-alike letters, drop invisible
 * characters, trim, collapse inner whitespace, drop ONE trailing ".", lowercase.
 * Examples: "  AsTute " -> "astute", "soli\u200Bloquy" -> "soliloquy",
 *           "ｓｏｌｏ" -> "solo", "astute." -> "astute"
 *
 * Note: we do NOT delete spaces inside the text. "as tute" stays "as tute",
 * which the validator later rejects as "not a word". Silently gluing pieces
 * together could accept things the player didn't actually type as one word.
 * Other punctuation ("don't", "e-mail") is kept too, and rejected later.
 */
export function normalizeWord(raw: string): string {
  return raw
    .normalize("NFKC") // full-width "ｓ" -> "s", the "ﬁ" ligature -> "fi"
    .replace(INVISIBLE, "") // "soli\u200Bloquy" -> "soliloquy"
    .trim() // "  astute  " -> "astute"
    .replace(/\.$/, "") // "astute." -> "astute" (iPhone: double-tap space)
    .trimEnd() // "astute ." -> "astute"
    .replace(/\s+/g, " ") // "as    tute" -> "as tute" (tabs/newlines too)
    .toLowerCase(); // "ASTUTE" -> "astute"
}
