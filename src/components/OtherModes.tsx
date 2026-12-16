"use client";
// =============================================================================
// OtherModes — the "Other modes" screen (/modes): every mode that isn't
// Classic, all on one screen. (Classic is the home page's "Play classic".)
//
//   Survival     seconds per word            [10s] [5s] [3s]   starts at once
//   Sprint       1 minute                    [1 min sprint]    starts at once
//   Multiplayer  [ Create a room ]                             a new room, at once
//                Have a code? [_____] [Join]                   a friend's room
//
// Survival and Sprint are ModePicker's cards (the same ones the waiting room
// uses), with `startsOnTap` and your saved bests under the keys. Every key
// here DOES something right away, so they're all solid emerald
// (CHOICE_KEY_STATE.action); only Join is a quieter secondary button.
// =============================================================================

import type { GameMode } from "@/lib/game/modes";
import { ModePicker } from "./ModePicker";
import { PlayWithFriends } from "./PlayWithFriends";
import { ModeCard } from "./ui";

export interface OtherModesProps {
  onPick: (mode: GameMode) => void; // start a timed game
  bests: Partial<Record<GameMode, number>>; // saved best points per timed mode
}

export function OtherModes({ onPick, bests }: OtherModesProps) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {/* No `selected`: tapping a key starts the game at once, so a pre-highlighted mode would only look like a recommendation. */}
      <ModePicker startsOnTap onPick={onPick} bests={bests} />
      <ModeCard title="Multiplayer" hint="">
        <PlayWithFriends />
      </ModeCard>
    </div>
  );
}
