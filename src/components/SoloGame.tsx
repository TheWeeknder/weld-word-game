"use client";
// =============================================================================
// SoloGame — single player, shared by two pages so nothing is written twice:
//
//   /classic  (classic)  -> a Classic game starts straight away (3 · 2 · 1).
//                           Classic has no clock (the code calls it "zen").
//   /modes               -> "Other modes": Survival, Sprint and Multiplayer
//                           (create or join a room), all on one screen. The
//                           timed games are played right here.
//
// This file only decides WHICH screen to show. All the rules live in
// lib/game (pure logic) and are wired together by the useGame hook.
//
//   loading / error -> waiting for the word lists
//   "setup"         -> /modes: Other modes
//                      /classic: nothing (the game starts at once)
//   "playing"       -> score, letters, countdown bar (Classic: stopwatch,
//                      Exit, Skip; Sprint: Skip), answer box
//   "over"          -> final points, reason, high scores, play again / home
//                      (Classic: the session summary instead; it has no high
//                      scores). Every finished game is also counted for the
//                      Stats page.
//
// "use client" = this component runs in the browser, which we need because
// it uses React hooks and downloads the word lists with fetch().
// =============================================================================

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGame } from "@/hooks/useGame";
import { useHighScores } from "@/hooks/useHighScores";
import { useStats } from "@/hooks/useStats";
import { useWordData } from "@/hooks/useWordData";
import { type HighScoreEntry, bestFor, insertScore, rankFor } from "@/lib/game/highScores";
import { type GameMode, isSprint, isZen, TIMED_MODES } from "@/lib/game/modes";
import { scoreFor } from "@/lib/game/scoring";
import { skippedPairs } from "@/lib/game/stats";
import { GameOver } from "./GameOver";
import { OtherModes } from "./OtherModes";
import { PlayingScreen } from "./PlayingScreen";
import { BackLink, ScreenHeader } from "./ui";
import { ZenSummary } from "./ZenSummary";

export function SoloGame({ classic = false }: { classic?: boolean }) {
  const router = useRouter();
  const { data, loading, error } = useWordData();
  const { state, secondsLeft, secondsElapsed, startsAt, start, submit, reset, skip, exit, exampleWords } =
    useGame(data);

  // Next.js keeps this page alive (hidden) when you navigate away, so its
  // state would otherwise still be there when you come back: e.g. the old
  // game-over screen. This cleanup runs whenever the page is hidden and
  // resets the game, so the page always opens fresh: /modes on its mode
  // cards, /classic on a new game. (useLayoutEffect: the reset happens before
  // the page is hidden, so the old screen never flashes on the way back.)
  useLayoutEffect(() => () => reset(), [reset]);

  // /classic: start a Classic game as soon as the word lists are ready. This
  // is the one effect that starts a game: arriving on the page (or coming
  // back to it, which reset it to "setup" above) IS the "Play classic" tap.
  // Guarded by "setup", so it starts exactly one game each time. (No
  // dependency list: `start` is a new function every render; the guard is
  // what keeps it from running twice.)
  useEffect(() => {
    if (classic && data && state.phase === "setup") start("zen");
  });

  const { boards, save } = useHighScores();
  const { record } = useStats();

  // --- High scores -----------------------------------------------------------
  // This mode's board as it was when the game STARTED. The saved board
  // changes the moment the game ends, but the rank ("New high score! #2") and
  // the board on the game-over screen are worked out from the OLD one, so
  // they're right on the very first render.
  const [boardBeforeGame, setBoardBeforeGame] = useState<HighScoreEntry[]>([]);

  /** Start a game, remembering the board from before it (Classic has none). */
  function startGame(mode: GameMode) {
    setBoardBeforeGame(isZen(mode) ? [] : boards[mode]);
    start(mode);
  }

  // Only meaningful once the game is over: this game's points, its place on
  // the board (or null) and the board including it.
  const points = scoreFor(state.usedWords);
  const rank = rankFor(boardBeforeGame, points);
  const shownBoard =
    rank === null ? boardBeforeGame : insertScore(boardBeforeGame, { streak: state.streak, words: state.usedWords });

  // The game-over screen's "Play again" reuses the last mode. It only
  // renders when mode is set, so the fallback never actually runs.
  const lastMode = state.mode;
  function playAgain() {
    if (lastMode) startGame(lastMode);
  }

  // Pairs skipped this game (Sprint and Classic only; always 0 in Survival).
  const skipped = skippedPairs(state);

  // When a game ends (by a wrong answer, the timer OR Classic's Exit):
  //   1. count it on the Stats page (every solo mode), then
  //   2. save it to the high score board if it made it (timed modes only).
  // An effect is the one place that sees every way a game can end.
  // The ref remembers which game (roundId) was already handled, so a game is
  // never added twice, e.g. when React runs the effect again.
  const handledRoundRef = useRef<number | null>(null);
  useEffect(() => {
    if (state.phase !== "over" || !state.mode) return;
    if (handledRoundRef.current === state.roundId) return;
    handledRoundRef.current = state.roundId;

    // 1. Stats. A Classic game exited before answering OR skipping anything
    //    isn't really a game, so it isn't counted.
    const words = state.usedWords.length;
    if (!(isZen(state.mode) && words === 0 && skipped === 0)) record({ mode: state.mode, words, skipped, lengths: state.usedWords.map((w) => w.length) });

    // 2. High scores (Classic has no board).
    if (isZen(state.mode)) return;
    if (rankFor(boardBeforeGame, scoreFor(state.usedWords)) === null) return; // didn't make the board
    save(state.mode, { streak: state.streak, words: state.usedWords });
  }, [state.phase, state.roundId, state.mode, state.streak, state.usedWords, skipped, boardBeforeGame, save, record]);

  // Setup screen: the best score for every mode (the picker shows the ones above 0).
  const bests = Object.fromEntries(TIMED_MODES.map((mode) => [mode, bestFor(boards, mode)]));
  const zen = state.mode !== null && isZen(state.mode);

  return (
    <>
      {/* --- Word lists still downloading, or failed --- */}
      {loading && <p className="text-muted">Loading word lists…</p>}
      {error && <p className="text-danger">Could not load the word lists: {error}</p>}

      {/* --- Other modes: Survival, Sprint and Multiplayer --- */}
      {!classic && data && state.phase === "setup" && (
        <section className="flex w-full flex-col items-center gap-8 text-center">
          <ScreenHeader title="Other modes" />
          <OtherModes onPick={startGame} bests={bests} />
          <BackLink />
        </section>
      )}

      {/* --- The 3 · 2 · 1, then playing (same screen, see PlayingScreen) --- */}
      {data && (state.phase === "countdown" || state.phase === "playing") && state.mode && (
        <PlayingScreen
          state={state}
          secondsLeft={secondsLeft}
          countdownEndsAt={startsAt}
          onSubmit={submit}
          best={isZen(state.mode) ? undefined : bestFor(boards, state.mode)}
          secondsElapsed={secondsElapsed}
          onSkip={zen || isSprint(state.mode) ? skip : undefined}
          onExit={zen ? exit : undefined}
        />
      )}

      {/* --- Classic: the session summary after Exit --- */}
      {data && state.phase === "over" && zen && (
        <ZenSummary
          words={state.usedWords}
          wordTimes={state.wordTimes}
          totalMs={state.sessionMs}
          onPlayAgain={playAgain}
          onHome={() => router.push("/")}
        />
      )}

      {/* --- Game over (timed modes) --- */}
      {data && state.phase === "over" && !zen && state.pair && state.gameOverReason && state.mode && (
        <GameOver
          words={state.usedWords}
          board={shownBoard}
          rank={rank}
          reason={state.gameOverReason}
          lastInput={state.lastInput}
          pair={state.pair}
          mode={state.mode}
          exampleWords={exampleWords}
          skipped={skipped} // Sprint's Skip (0 elsewhere)
          onPlayAgain={playAgain}
          onHome={() => router.push("/")}
        />
      )}
    </>
  );
}
