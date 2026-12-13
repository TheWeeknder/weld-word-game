"use client";
// =============================================================================
// useDailyBoard.ts — the Daily Weld's global board for one day, for the
// results screen and the home card.
//
//   status   "loading" -> "ready" (we have the board) or "unavailable" (the
//            server can't be reached; the rest of the daily works as normal)
//   view     the board as this device sees it (see BoardView)
//   submit   hand in the official run (with the strict clock, only if the
//            server noted its Start)
//   rename   set your public name on the board
//
// The board is fetched when the screen appears, and again whenever the tab
// comes back into view (other players keep finishing during the day).
//
// RESENDING: give it `officialRun` (today's official result saved on this
// device) and, if a fetched board says this device isn't on it yet, the run
// is handed in then, once. That catches results that never arrived: played
// offline, the connection dropped at the end, or refused earlier. (Only with
// the strict clock off: with it on, a late result would just be refused.)
// Answers can arrive out of order (a slow fetch after a quick submit), so
// each request gets a number and only an answer NEWER than the one on screen
// replaces it.
// =============================================================================

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchBoard, renameOnBoard, submitRun } from "@/lib/browser/dailyBoardApi";
import { DAILY_BOARD_STRICT_CLOCK } from "@/lib/multiplayer/config";
import type { BoardError, BoardView } from "@/lib/multiplayer/dailyBoard";

export type BoardStatus = "loading" | "ready" | "unavailable";

/**
 * What handing in the run ended with, when it didn't simply work: "offline"
 * (it couldn't be sent), or the board's reason for saying no (e.g. "BAD_RUN").
 */
export type SubmitProblem = "offline" | BoardError | null;

/** An official run, as the board takes it. */
export interface BoardRun {
  name: string;
  words: (string | null)[];
  skipped: number[];
}

export interface UseDailyBoardResult {
  status: BoardStatus;
  view: BoardView | null;
  submitProblem: SubmitProblem; // "offline": the run couldn't be sent; otherwise why the board said no
  /** Send the official run; `started` = the promise from startRun (true if the server noted the Start). */
  submit: (started: Promise<boolean>, run: BoardRun) => void;
  /** Set your public name. Resolves to "ok", "rejected" (not allowed) or "failed". */
  rename: (name: string) => Promise<"ok" | "rejected" | "failed">;
}

const SUBMIT_TRIES = 3;
const RETRY_DELAY_MS = 1500;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Loaded {
  day: string;
  status: Exclude<BoardStatus, "loading">;
  view: BoardView | null;
}

/**
 * The board for `day`, fetched only while `enabled` (e.g. once there's a
 * result to show). `officialRun`: today's official result on this device, to
 * resend if the board doesn't have it (see RESENDING above).
 */
export function useDailyBoard(
  day: string | null,
  enabled: boolean,
  officialRun: BoardRun | null = null,
): UseDailyBoardResult {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [submitProblem, setSubmitProblem] = useState<SubmitProblem>(null);
  // The day a run was already handed in for (or is on its way), so a resend
  // never doubles up with the hand-in at the end of the run.
  const sentDayRef = useRef<string | null>(null);

  // Request numbers: `sent` counts requests, `shown` is the newest one on screen.
  const sentRef = useRef(0);
  const shownRef = useRef(0);
  const nextRequest = useCallback(() => ++sentRef.current, []);
  const show = useCallback((request: number, next: Loaded) => {
    if (request < shownRef.current) return; // an older answer than the one on screen
    shownRef.current = request;
    setLoaded(next);
  }, []);

  /** Hand in `run` (retrying network blips), then show the board as it stands. */
  const send = useCallback(
    async (sendDay: string, run: BoardRun) => {
      for (let attempt = 1; attempt <= SUBMIT_TRIES; attempt++) {
        try {
          const request = nextRequest();
          const result = await submitRun(sendDay, run);
          if (result.ok) {
            setSubmitProblem(null);
            show(request, { day: sendDay, status: "ready", view: result.view });
            return;
          }
          // Already handed in (e.g. by another tab) is fine: it's on the board.
          // Otherwise keep the reason, and show the board as it stands.
          if (result.error !== "ALREADY_SUBMITTED") setSubmitProblem(result.error as BoardError);
          const again = nextRequest();
          const view = await fetchBoard(sendDay).catch(() => null);
          if (view) show(again, { day: sendDay, status: "ready", view });
          return;
        } catch {
          if (attempt < SUBMIT_TRIES) await wait(RETRY_DELAY_MS); // a network blip: try again
        }
      }
      setSubmitProblem("offline");
    },
    [nextRequest, show],
  );

  // After a fetch: not on the board, but this device has today's official
  // result? Hand it in now (once per day; never with the strict clock).
  const resendIfMissing = useEffectEvent((view: BoardView) => {
    if (DAILY_BOARD_STRICT_CLOCK || !officialRun || view.run === "submitted") return;
    if (sentDayRef.current === view.day) return;
    sentDayRef.current = view.day;
    void send(view.day, officialRun);
  });

  // --- Fetch now, and again when the tab comes back into view ---------------
  useEffect(() => {
    if (!day || !enabled) return;
    let cancelled = false;
    const load = () => {
      const request = nextRequest();
      return fetchBoard(day)
        .then((view) => {
          if (cancelled) return;
          show(request, { day, status: "ready", view });
          resendIfMissing(view);
        })
        .catch(() => {
          // Keep a board we already have; only say "unavailable" if we never got one.
          if (!cancelled) setLoaded((old) => (old?.day === day && old.view ? old : { day, status: "unavailable", view: null }));
        });
    };
    void load();
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [day, enabled, nextRequest, show]);

  const submit = useCallback<UseDailyBoardResult["submit"]>(
    (started, run) => {
      if (!day) return;
      setSubmitProblem(null);
      sentDayRef.current = day; // set right away, so a board fetch in flight won't resend it
      void (async () => {
        // Strict clock: the server never saw the Start, so it can't be on the
        // board (the view says why). Otherwise send it anyway.
        if (!(await started) && DAILY_BOARD_STRICT_CLOCK) return;
        await send(day, run);
      })();
    },
    [day, send],
  );

  const rename = useCallback<UseDailyBoardResult["rename"]>(
    async (name) => {
      if (!day) return "failed";
      try {
        const request = nextRequest();
        const result = await renameOnBoard(day, name);
        if (!result.ok) return "failed";
        show(request, { day, status: "ready", view: result.view });
        return result.nameRejected ? "rejected" : "ok";
      } catch {
        return "failed";
      }
    },
    [day, nextRequest, show],
  );

  const current = loaded?.day === day ? loaded : null;
  return {
    status: current?.status ?? "loading",
    view: current?.view ?? null,
    submitProblem,
    submit,
    rename,
  };
}
