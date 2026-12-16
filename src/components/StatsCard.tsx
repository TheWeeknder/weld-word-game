// =============================================================================
// StatsCard — one tab's numbers on the Stats page, in one stamped card:
//
//   Classic                                  <- which mode these numbers are for
//     4          2            5               <- Played · Current streak · Best streak
//   Played  Current streak  Best streak
//         9                 5.4               <- Longest word · Average length (letters)
//   Word lengths
//     10+ ▕ 0 ▏                                <- one bar per word length: how many
//       5 ▕███ 12 ▏                              words you found with that many letters,
//       4 ▕██ 7 ▏                                the last game's longest word in emerald
//   ─────────────────────────────
//   [            Play            ]
//
// Every letter is a point, so the card shows off LONG words: the chart
// nudges you to find more of them. It only DRAWS the numbers it's given;
// StatsScreen picks the tab and reads the saved stats.
//
// DailyStatsCard is the Daily tab's card: the same layout, with the daily's
// own numbers (all-green days, best score) and a chart of how many pairs
// beat the average (🟩) each day instead of word lengths.
// =============================================================================

import { DAILY_TIER_PLAN } from "@/lib/game/config";
import { type DailyTotals, perfectRows } from "@/lib/game/dailyBook";
import { type DistributionRow, type ModeStats, averageLength, hasLengths, lengthRows } from "@/lib/game/stats";
import { CARD, LinkButton, SectionHeading } from "./ui";

/** One big number with its small label underneath. `wide` = half a row instead of a third. */
function Stat({ label, value, wide = false }: { label: string; value: string | number; wide?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-col items-center ${wide ? "col-span-3" : "col-span-2"}`}>
      <span className="font-display text-headline leading-tight tabular-nums">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

/** One row of a chart: the range on the left, a bar as long as its share of the total. */
function ChartRow({ row, top }: { row: DistributionRow; top: number }) {
  // At least a sliver (8%) so a 0 still has a little bar to sit in.
  const width = `${Math.max(8, (row.count / top) * 100)}%`;
  return (
    <li className="flex items-center gap-2.5 text-sm">
      <span className="w-12 shrink-0 text-right text-muted tabular-nums">{row.label}</span>
      <span className="flex min-w-0 flex-1">
        <span
          style={{ width }}
          className={
            "min-w-7 rounded-key px-2 text-right font-semibold tabular-nums " +
            (row.isLast ? "bg-accent text-on-accent ring-1 ring-foreground" : "bg-surface-muted")
          }
        >
          {row.count}
        </span>
      </span>
    </li>
  );
}

export function StatsCard({
  title,
  stats,
  streak,
}: {
  title: string; // "All modes", "Classic", "Survival · 10s"…
  stats: ModeStats;
  streak: number; // the current day streak, as shown today (see streakFor)
}) {
  const rows = lengthRows(stats);
  const top = Math.max(1, ...rows.map((row) => row.count)); // the longest bar fills the row
  const anyWords = hasLengths(stats); // false until a game with words is played (lengths are newer than the other stats)

  return (
    <section className={`flex w-full flex-col gap-5 p-5 text-left ${CARD}`}>
      <SectionHeading>{title}</SectionHeading>

      {/* Six columns: the first row's three numbers take two each, the second row's two take three. */}
      <div className="grid grid-cols-6 gap-x-2 gap-y-3 text-center">
        <Stat label="Played" value={stats.played} />
        <Stat label="Current streak" value={streak} />
        <Stat label="Best streak" value={stats.bestStreak} />
        <Stat label="Longest word" value={anyWords ? stats.longestWord : "–"} wide />
        {/* One decimal at most: 5.4, but 5 rather than 5.0. */}
        <Stat label="Average length" value={anyWords ? Math.round(averageLength(stats) * 10) / 10 : "–"} wide />
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-semibold">Word lengths</h4>
        {!anyWords ? (
          <p className="text-sm text-muted">No words yet. Your word lengths will show up here.</p>
        ) : (
          <ol className="flex flex-col gap-1.5" aria-label="Number of words by length">
            {rows.map((row) => (
              <ChartRow key={row.label} row={row} top={top} />
            ))}
          </ol>
        )}
      </div>

      <div className="border-t border-line pt-4">
        <LinkButton href="/classic" className="w-full">
          Play
        </LinkButton>
      </div>
    </section>
  );
}

/** The Daily tab: days played, the day streak, all-green days, best score and 🟩 per day. */
export function DailyStatsCard({ totals, streak }: { totals: DailyTotals; streak: number }) {
  const rows = perfectRows(totals, DAILY_TIER_PLAN.length);
  const top = Math.max(1, ...rows.map((row) => row.count));

  return (
    <section className={`flex w-full flex-col gap-5 p-5 text-left ${CARD}`}>
      <SectionHeading>Daily Weld</SectionHeading>

      <div className="grid grid-cols-6 gap-x-2 gap-y-3 text-center">
        <Stat label="Played" value={totals.played} />
        <Stat label="Current streak" value={streak} />
        <Stat label="Best streak" value={totals.bestStreak} />
        <Stat label="All-green days" value={totals.perfectDays} wide />
        <Stat label="Best score" value={totals.bestPoints} wide />
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-semibold">Pairs that beat the average</h4>
        {totals.played === 0 ? (
          <p className="text-sm text-muted">No dailies yet. Play today&apos;s to start a streak.</p>
        ) : (
          <ol className="flex flex-col gap-1.5" aria-label="Number of days by pairs that beat the average">
            {rows.map((row) => (
              <ChartRow key={row.label} row={row} top={top} />
            ))}
          </ol>
        )}
      </div>

      <div className="border-t border-line pt-4">
        <LinkButton href="/daily" className="w-full">
          Play today&apos;s
        </LinkButton>
      </div>
    </section>
  );
}
