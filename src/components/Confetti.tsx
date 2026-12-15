"use client";
// =============================================================================
// Confetti — a short burst of "stamp confetti" out of the letter tiles when
// you weld a long word (5+ letters; the rule and the sizes are in
// lib/game/celebration.ts). Longer words, bigger burst; the biggest also get
// a tilted "Great weld!" sticker.
//
//            ▪    ◆        ●
//         ◆    ╲  ▪   ◆  ╱    ▪
//            ┌───┐       ┌───┐
//            │ C │   …   │ t │
//            └───┘       └───┘
//
// THE LOOK: each piece is a tiny paper cut-out (a square, a strip or a dot)
// with the game's ink outline, in emerald, amber or paper, so it looks like
// the tiles and buttons, not generic party confetti.
//
// THE MOTION is a tiny bit of real physics, so it looks natural: each piece
// is THROWN up and out of a tile, AIR DRAG slows it, and GRAVITY turns it
// over at the top and brings it down. Drag also caps how fast it can fall,
// so the way down is a gentle drift (with a little side-to-side flutter,
// like paper) rather than a drop. One smooth path, no separate "float" step:
// the path is worked out ahead of time and sampled into FRAMES keyframes
// that Motion plays back linearly. About 1.3–1.6s in all, fading out over
// the last part. Only `transform` and `opacity` animate, so phones stay smooth.
//
// IT NEVER GETS IN THE WAY: it's an overlay on its parent (put it inside a
// `relative` box around the tiles), it ignores taps (pointer-events-none),
// never takes focus, and screen readers skip it (aria-hidden). Players who
// turned on "reduce motion" get no confetti at all.
//
// WHEN it plays: the parent passes `burst`, a number that changes with every
// accepted word (the word count), and `level` for that word (null = no
// confetti). Whenever `burst` changes to a word with a level, a NEW burst
// starts and replaces the last one (`key`), so fast typing never piles
// bursts up. A short word or a skip leaves a running burst to finish. Nothing
// plays for the `burst` the screen opened with (e.g. rejoining a multiplayer
// game with words already played).
// The pieces' directions come from a seeded random generator (createRng), so
// the same burst always draws the same way; React likes render to be pure.
// =============================================================================

import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import type { CelebrationLevel } from "@/lib/game/celebration";
import { createRng } from "@/lib/game/random";
import { STICKER } from "./ui";

/** A piece's shape (sizes in Tailwind units; all with a 2px ink outline). */
const SHAPES = ["size-2.5 rounded-[2px]", "h-3.5 w-1.5 rounded-[2px]", "size-2.5 rounded-full"] as const;
/** The fills: the game's emerald, the "close" amber, and bright paper. */
const FILLS = ["bg-accent", "bg-near", "bg-paper"] as const;
/** Where pieces start: the centres of the two letter tiles (as % of the box). */
const ORIGINS = ["20%", "80%"] as const;

/** Pulls pieces down (px/s²). */
const GRAVITY = 520;
/** Air drag (per second): slows the throw, and caps the fall at GRAVITY / DRAG px/s. */
const DRAG = 3;
/** How many keyframes each piece's path is sampled into. */
const FRAMES = 32;
/** When the fade-out starts, as a share of the flight. */
const FADE_FROM = 0.7;

interface Piece {
  left: string; // which tile it flies out of
  shape: string;
  fill: string;
  // The path, one entry per keyframe (FRAMES + 1 of each):
  x: number[]; // px, sideways from its tile
  y: number[]; // px, down from its tile (negative = above)
  rotate: number[]; // degrees
  scale: number[];
  opacity: number[];
  delay: number; // seconds
  duration: number; // seconds
}

/** The pieces for one burst: always the same for the same burst number. */
function makePieces(burst: number, count: number, big: boolean): Piece[] {
  const random = createRng(`confetti|${burst}`);
  const between = (low: number, high: number) => low + random() * (high - low);
  const power = big ? 1.15 : 1; // the big burst is thrown a little harder
  const terminal = GRAVITY / DRAG; // the fastest a piece can fall
  return Array.from({ length: count }, (_, i) => {
    const left = ORIGINS[i % ORIGINS.length];
    // Up and outward: the left tile's pieces lean left, the right tile's right.
    const outward = left === ORIGINS[0] ? -1 : 1;
    const angle = (between(-140, -40) * Math.PI) / 180; // -90° = straight up
    const speed = between(480, 820) * power;
    const vx = Math.cos(angle) * speed + outward * between(0, 80);
    const vy = -Math.sin(angle) * speed; // upward speed (px/s)
    const duration = between(1.3, 1.6);
    const spin = between(-480, 480); // degrees of tumbling over the flight
    const flutter = between(4, 9); // px of side-to-side wobble on the way down
    const flutterRate = between(9, 14); // radians per second
    const phase = random() * Math.PI * 2;

    const x: number[] = [];
    const y: number[] = [];
    const rotate: number[] = [];
    const scale: number[] = [];
    const opacity: number[] = [];
    for (let f = 0; f <= FRAMES; f++) {
      const share = f / FRAMES;
      const t = duration * share;
      // A throw with air drag (the exact solution, no step-by-step error):
      // `slowed` is how far a 1px/s throw has carried after t seconds.
      const slowed = (1 - Math.exp(-DRAG * t)) / DRAG;
      // The flutter grows in over the first half second, once it's slowed down.
      const wobble = flutter * Math.min(1, t / 0.5) * Math.sin(flutterRate * t + phase);
      x.push(vx * slowed + wobble);
      y.push(-((vy + terminal) * slowed - terminal * t));
      // Tumbles fast at the throw, then keeps turning slowly as it drifts.
      rotate.push(spin * (0.5 * slowed * DRAG + 0.5 * share));
      scale.push(Math.min(1, 0.4 + (t / 0.12) * 0.6)); // grows to full size in 0.12s
      opacity.push(share < FADE_FROM ? 1 : 1 - (share - FADE_FROM) / (1 - FADE_FROM));
    }
    return {
      left,
      shape: SHAPES[Math.floor(random() * SHAPES.length)],
      fill: FILLS[Math.floor(random() * FILLS.length)],
      x,
      y,
      rotate,
      scale,
      opacity,
      delay: between(0, 0.08),
      duration,
    };
  });
}

export interface ConfettiProps {
  burst: number; // goes up with every accepted word
  level: CelebrationLevel | null; // the latest word's celebration (null = none)
}

export function Confetti({ burst, level }: ConfettiProps) {
  const reduceMotion = useReducedMotion();
  // The last `burst` seen (starting with the one the screen opened with, so
  // that one never plays), and the burst on screen now (`id` counts up, so
  // a new game's word #1 is still a new burst).
  const [seen, setSeen] = useState(burst);
  const [shown, setShown] = useState<{ id: number; level: CelebrationLevel } | null>(null);
  if (burst !== seen) {
    // React's "adjust state while rendering" pattern: no effect, no extra paint.
    setSeen(burst);
    if (level) setShown({ id: (shown?.id ?? 0) + 1, level });
  }
  const pieces = useMemo(
    () => (shown ? makePieces(shown.id, shown.level.pieces, shown.level.sticker) : []),
    [shown],
  );

  if (reduceMotion || !shown) return null;

  return (
    <div key={shown.id} className="pointer-events-none absolute inset-0 z-10" aria-hidden>
      {pieces.map((piece, i) => (
        <motion.span
          key={i}
          className={`absolute top-2/5 -mt-1.5 -ml-1.5 border-2 border-foreground ${piece.shape} ${piece.fill}`}
          style={{ left: piece.left }}
          initial={{ x: 0, y: 0, rotate: 0, scale: 0.4, opacity: 1 }}
          // The physics path, played back evenly: the keyframes already hold
          // the speeding up and slowing down, so no easing on top.
          animate={{ x: piece.x, y: piece.y, rotate: piece.rotate, scale: piece.scale, opacity: piece.opacity }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: "linear" }}
        />
      ))}
      {shown.level.sticker && (
        // "Great weld!": slams in big with an overshoot (like ease-snap),
        // holds while the confetti hangs, then floats up and fades.
        <motion.span
          className={`${STICKER} absolute -top-5 left-1/2 -translate-x-1/2 text-sm whitespace-nowrap`}
          initial={{ opacity: 0, scale: 0.6, y: 0, rotate: 3 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1.25, 1, 1], y: [0, 0, 0, -12], rotate: 3 }}
          transition={{ duration: 1.5, times: [0, 0.15, 0.75, 1], ease: "easeOut" }}
        >
          Great weld!
        </motion.span>
      )}
    </div>
  );
}
