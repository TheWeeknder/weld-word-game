"use client";
// =============================================================================
// useTutorialOffer.ts — should the home page offer the first-time tutorial
// (the TutorialInvite pop-up)?
// And a way to remember that it's been finished or skipped.
//
// It reads three things saved on this device (each with
// useSyncExternalStore, like useStats): the tutorial mark, your stats and
// your Daily Weld results. The rule itself is shouldOfferTutorial (pure,
// tested): only someone who never finished or skipped it AND has never
// played gets the pop-up.
//
// While the page is built on the server nothing is known, so the answer
// there is "don't offer": the pop-up opens in the browser right after, and
// regulars never see it flash.
// =============================================================================

import { useSyncExternalStore } from "react";
import { loadDaily, subscribeDaily } from "@/lib/browser/dailyStore";
import { loadStats, subscribeStats } from "@/lib/browser/statsStore";
import { type TutorialMark, loadTutorialMark, saveTutorialMark, subscribeTutorial } from "@/lib/browser/tutorialStore";
import { shouldOfferTutorial } from "@/lib/game/tutorial";

const onServer = () => true; // on the server: treat as "seen" and "played" (no pop-up)

export interface UseTutorialOfferResult {
  offer: boolean; // pop up the tutorial invite
  mark: (mark: TutorialMark) => void; // remember "done" or "skipped"
}

export function useTutorialOffer(): UseTutorialOfferResult {
  const seen = useSyncExternalStore(subscribeTutorial, () => loadTutorialMark() !== null, onServer);
  const playedSolo = useSyncExternalStore(subscribeStats, () => loadStats().all.played > 0, onServer);
  const playedDaily = useSyncExternalStore(subscribeDaily, () => loadDaily().totals.played > 0, onServer);
  return {
    offer: shouldOfferTutorial({ seen, hasPlayed: playedSolo || playedDaily }),
    mark: saveTutorialMark,
  };
}
