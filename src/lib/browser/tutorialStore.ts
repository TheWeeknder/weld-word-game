// =============================================================================
// tutorialStore.ts — remembers, on this device, that you've finished or
// skipped the first-time tutorial, so the home page stops popping it up.
// One small value in localStorage: "done" or "skipped".
//
// WHY one file: this is the only code that touches storage for the tutorial
// (the same pattern as dailyStore.ts). Who gets offered it is a pure rule:
// shouldOfferTutorial in lib/game/tutorial.ts.
// =============================================================================

/** The localStorage key: "done" (finished it) or "skipped" (closed the pop-up). */
export const TUTORIAL_STORAGE_KEY = "letter-bridge:tutorial";

export type TutorialMark = "done" | "skipped";

// The "storage" event only fires for changes made in OTHER tabs; this one is
// for changes made in THIS tab, so both update the screen.
const LOCAL_CHANGE_EVENT = "letter-bridge:tutorial-changed";

/** Call `onChange` whenever the mark changes (in this tab or another). */
export function subscribeTutorial(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCAL_CHANGE_EVENT, onChange);
  };
}

/** The saved mark, or null if the tutorial was never finished or skipped. */
export function loadTutorialMark(): TutorialMark | null {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    return raw === "done" || raw === "skipped" ? raw : null;
  } catch {
    return null; // storage blocked (e.g. strict privacy modes)
  }
}

/** Save the mark and tell this tab's screen to update. */
export function saveTutorialMark(mark: TutorialMark): void {
  try {
    // "done" always wins: finishing after skipping is still finishing.
    if (mark === "skipped" && loadTutorialMark() === "done") return;
    localStorage.setItem(TUTORIAL_STORAGE_KEY, mark);
    window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
  } catch {
    // Storage blocked or full: the pop-up may show again next time. No harm.
  }
}
