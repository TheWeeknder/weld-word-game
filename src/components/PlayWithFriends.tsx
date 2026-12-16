"use client";
// =============================================================================
// PlayWithFriends — the way into multiplayer, inside the Multiplayer card on
// "Other modes" (OtherModes): create a new room (you get a fresh code to
// share), or type a friend's code to join theirs. Both just go to
// /room/<CODE>; the room page does the rest.
//
// "Create a room" is a solid emerald key (it starts something right away);
// joining is the quieter second choice under it.
// =============================================================================

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROOM_CODE_LENGTH } from "@/lib/multiplayer/config";
import { isValidRoomCode, newRoomCode, normalizeRoomCode } from "@/lib/multiplayer/roomCode";
import { Button, CHOICE_KEY, CHOICE_KEY_STATE, INPUT_BASE, INPUT_BORDER } from "./ui";

export function PlayWithFriends() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const cleanCode = normalizeRoomCode(code);
  const canJoin = isValidRoomCode(cleanCode);

  function join(event: React.FormEvent) {
    event.preventDefault(); // stop the browser from reloading the page
    if (canJoin) router.push(`/room/${cleanCode}`);
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <button
        type="button"
        className={`${CHOICE_KEY} w-full ${CHOICE_KEY_STATE.action}`}
        onClick={() => router.push(`/room/${newRoomCode()}`)}
      >
        Create a room
      </button>
      <form onSubmit={join} className="flex w-full flex-col gap-2">
        <label htmlFor="room-code" className="text-sm font-semibold">
          Have a code?
        </label>
        <div className="flex w-full gap-2">
          <input
            id="room-code"
            value={code}
            onChange={(e) => setCode(normalizeRoomCode(e.target.value).slice(0, ROOM_CODE_LENGTH))}
            placeholder="Room code"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            className={`${INPUT_BASE} ${INPUT_BORDER.normal} text-lg font-bold tracking-widest uppercase placeholder:font-normal placeholder:tracking-normal placeholder:normal-case`}
          />
          <Button type="submit" variant="secondary" disabled={!canJoin}>
            Join
          </Button>
        </div>
      </form>
    </div>
  );
}
