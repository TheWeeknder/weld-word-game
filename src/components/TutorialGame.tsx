"use client";
// =============================================================================
// TutorialGame — the first-time tutorial ("/tutorial"): three fixed pairs
// with Weld coaching you through them, then "You're ready!".
//
//   playing   -> "Pair 1 of 3", your points, a "Weld says" card, the two
//                letter tiles and the answer box. No clock.
//                  1. C…t  "Try cat!" (the word is given)
//                  2. S…e  "Now go long: 5 or more letters" -> confetti
//                  3. B…d  "Longer words score more… Try brokenhearted!"
//                A good word that's too short stays on the pair with a nudge
//                and a Hint button (the rules: lib/game/tutorial.ts).
//   good job  -> after the last word, the same screen stays up so the big
//                confetti gets to play: Weld says "Good job!" and a
//                "Finish tutorial" button takes the answer box's place.
//   finished  -> "You're ready!", your three words, and where to go next:
//                the Daily Weld, Classic, Sprint and playing with friends.
//                Reaching it remembers "done", so the home page's pop-up
//                (TutorialInvite) never shows again.
//
// It's built from the same pieces as the other playing screens (ScoreCounter,
// LetterPair, Confetti, AnswerInput, and the Daily Weld's progress squares),
// so what you learn here looks exactly like the real game. Answers are
// checked with the same validateAnswer as every mode.
// =============================================================================

import Link from "next/link";
import { type ReactNode, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { useTutorialOffer } from "@/hooks/useTutorialOffer";
import { useWordData } from "@/hooks/useWordData";
import { APP_NAME } from "@/lib/brand";
import { celebrationFor } from "@/lib/game/celebration";
import { displayEnd, displayStart, matchedEnds } from "@/lib/game/display";
import { normalizeWord } from "@/lib/game/normalize";
import { scoreFor, wordPoints } from "@/lib/game/scoring";
import {
  TUTORIAL,
  allPairsDone,
  canShowHint,
  currentStep,
  initialTutorialState,
  isFinished,
  tutorialReducer,
} from "@/lib/game/tutorial";
import { explainWarning, validateAnswer } from "@/lib/game/validator";
import { AnswerInput } from "./AnswerInput";
import { Confetti } from "./Confetti";
import { Progress } from "./DailyPlayingScreen";
import { LetterPair, LetterTile } from "./LetterPair";
import { RuleIcon } from "./RuleParts";
import { ScoreCounter } from "./ScoreCounter";
import { BackLink, Button, INK_EDGE, LIST_CARD, LinkButton, QUIET_BUTTON, ScreenHeader, SectionHeading } from "./ui";
import { WeldSymbol } from "./WeldLogo";

/** A letter as the tiles show it, in bold, for the coach's sentences. */
function Letter({ children }: { children: string }) {
  return <strong className="font-sans">{children}</strong>;
}

/**
 * The "Weld says" card: the logo's symbol beside a line of coaching, and
 * room for a button (Hint). It sits ABOVE the tiles, so on phones the
 * keyboard never covers it.
 */
function Coach({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`flex w-full items-center gap-3 rounded-card bg-panel px-4 py-3 text-left shadow-stamp ${INK_EDGE}`}>
      <WeldSymbol className="w-10 shrink-0" />
      {/* role="status": read out each time the coaching changes. */}
      <p className="flex-1 text-sm" role="status">
        {children}
      </p>
      {action}
    </div>
  );
}

/** One "where to go next" row on the finished screen. */
function ExploreRow({ href, icon, title, children }: { href: string; icon: ReactNode; title: string; children: string }) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 px-4 py-3.5 text-sm transition-colors duration-150 ease-snap hover:bg-surface-muted"
      >
        <RuleIcon>{icon}</RuleIcon>
        <span className="flex-1">
          <strong>{title}</strong> {children}
        </span>
        <span aria-hidden>→</span>
      </Link>
    </li>
  );
}

export function TutorialGame() {
  const { data, error } = useWordData();
  const [state, dispatch] = useReducer(tutorialReducer, initialTutorialState);
  const [typed, setTyped] = useState(""); // what's in the box, for the letter tiles
  const { mark } = useTutorialOffer();

  // Next.js keeps this page alive (hidden) when you leave it. Start over
  // then, so coming back is a fresh tutorial.
  useLayoutEffect(() => () => dispatch({ type: "RESET" }), []);

  // Finishing remembers "done" (once), so the home page stops offering it.
  const finished = isFinished(state);
  const markedRef = useRef(false);
  useEffect(() => {
    if (!finished || markedRef.current) return;
    markedRef.current = true;
    mark("done");
  }, [finished, mark]);

  if (error) return <p className="text-danger">Could not load the word lists: {error}</p>;

  // --- You're ready! -------------------------------------------------------------
  if (finished) {
    return (
      <section className="flex w-full flex-col items-center gap-8 text-center">
        <ScreenHeader
          title="You're ready!"
          subtitle={`Good job! That's all there is to ${APP_NAME}: words that start and end with the letters, and longer words score more.`}
        />
        <ol className="flex flex-col items-center gap-2" aria-label="Your words">
          {state.words.map((word, i) => (
            <li key={word} className="flex items-center gap-3">
              <span className="flex gap-1" aria-hidden>
                <LetterTile letter={displayStart(TUTORIAL[i].pair)} size="mini" matched />
                <LetterTile letter={displayEnd(TUTORIAL[i].pair)} size="mini" matched />
              </span>
              <span className="font-sans text-lg font-bold">{word}</span>
              <span className="text-sm text-muted tabular-nums">+{wordPoints(word)}</span>
            </li>
          ))}
        </ol>

        <div className="flex w-full flex-col gap-3 text-left">
          <SectionHeading>Explore the modes</SectionHeading>
          <ul className={LIST_CARD}>
            <ExploreRow href="/daily" title="Daily Weld." icon={<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4" />}>
              One puzzle a day, the same for everyone, with a global board.
            </ExploreRow>
            <ExploreRow
              href="/classic"
              title="Classic."
              icon={
                <path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z" />
              }
            >
              On your own, at your own pace.
            </ExploreRow>
            <ExploreRow
              href="/modes"
              title="Sprint."
              icon={
                <>
                  <path d="M10 2h4M12 14l3-3" />
                  <circle cx="12" cy="14" r="8" />
                </>
              }
            >
              Against the clock: as many words as you can.
            </ExploreRow>
            <ExploreRow
              href="/modes"
              title="Play with friends."
              icon={
                <>
                  <circle cx="9" cy="8" r="3.5" />
                  <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
                </>
              }
            >
              A live room: the same letters for everyone, at the same time.
            </ExploreRow>
          </ul>
        </div>

        <div className="flex w-full flex-col items-center gap-3">
          <LinkButton href="/daily" className="w-full">
            Play the Daily Weld
          </LinkButton>
          <BackLink />
        </div>
      </section>
    );
  }

  if (!data) return <p className="text-muted">Loading the tutorial…</p>;
  const validation = data.validation;

  // --- Playing a step (or the "Good job!" pause after the last one) -------------
  const step = currentStep(state);
  const pairsDone = allPairsDone(state);
  const shownStep = step ?? TUTORIAL[TUTORIAL.length - 1]; // the pause keeps the last pair on screen
  const pair = shownStep.pair;
  const start = displayStart(pair);
  const end = displayEnd(pair);
  const lastWord = state.words.at(-1);

  function submit(input: string) {
    if (!step) return;
    const result = validateAnswer({ input, pair: step.pair, validation, usedWords: state.words });
    if (result.ok) {
      dispatch({ type: "SUBMIT_CORRECT", word: result.word });
    } else if (result.reason !== "EMPTY") {
      dispatch({ type: "WARN", warning: { reason: result.reason, word: normalizeWord(input) } });
    }
  }

  // What Weld says: the nudge after a too-short word wins; otherwise the step's own line.
  const hint = state.hintShown && (
    <>
      {" "}
      Try <strong className="font-sans">{shownStep.hint}</strong>!
    </>
  );
  const coaching = pairsDone ? (
    <>
      <strong>Good job!</strong>
    </>
  ) : state.nudge ? (
    <>
      Good word, but <strong className="font-sans">{state.nudge.word}</strong> is only {state.nudge.word.length} letters.
      Try {shownStep.minLetters} or more!{hint}
    </>
  ) : state.step === 0 ? (
    <>
      Type a word that <strong className="text-accent-text">starts</strong> with <Letter>{start}</Letter> and{" "}
      <strong className="text-accent-text">ends</strong> with <Letter>{end}</Letter>.{hint}
    </>
  ) : state.step === 1 ? (
    <>
      Nice weld! Every letter is a point. Now go long: a word with <strong>{shownStep.minLetters} or more letters</strong>.
      {hint}
    </>
  ) : (
    <>
      Longer words score more and get <strong>more confetti</strong>.{hint}
    </>
  );

  return (
    <section className="flex w-full flex-1 flex-col items-center justify-start gap-6 pt-2 compact:gap-3 compact:pt-0">
      <div className="-mb-2 flex min-h-11 w-full items-center justify-between compact:-mb-1">
        <Progress total={TUTORIAL.length} done={state.step} />
        <span className="text-sm font-semibold">Tutorial</span>
      </div>
      <ScoreCounter
        points={scoreFor(state.words)}
        words={state.words.length}
        wordsText={`Pair ${Math.min(state.step + 1, TUTORIAL.length)} of ${TUTORIAL.length}`}
        lastWordPoints={lastWord ? wordPoints(lastWord) : undefined}
      />
      <Coach
        action={
          canShowHint(state) && (
            <button type="button" className={`${QUIET_BUTTON} -mr-2 shrink-0`} onClick={() => dispatch({ type: "SHOW_HINT" })}>
              Hint
            </button>
          )
        }
      >
        {coaching}
      </Coach>
      <div className="relative">
        <LetterPair pair={pair} matched={pairsDone ? { start: true, end: true } : matchedEnds(typed, pair)} />
        <Confetti burst={state.words.length} level={celebrationFor(lastWord ?? null)} />
      </div>
      {pairsDone ? (
        <Button className="w-full" onClick={() => dispatch({ type: "FINISH" })}>
          Finish tutorial
        </Button>
      ) : (
        <AnswerInput
          onSubmit={submit}
          warning={state.warning ? explainWarning(state.warning, pair) : null}
          shakeKey={state.warningCount}
          onTextChange={setTyped}
        />
      )}
    </section>
  );
}
