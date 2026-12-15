"use client";
// =============================================================================
// TutorialInvite — the pop-up that greets first-time players on the home
// page and invites them to the tutorial (/tutorial). The same kind of pop-up
// as the Daily Weld's rules (Dialog), so the home page itself stays calm.
//
//                 [W·d]
//            Welcome to Weld!
//    Try a quick practice round. It takes
//             under a minute.
//   [      Start the tutorial      ]
//              Not now
//
// KEPT SHORT ON PURPOSE: a greeting, one line, one button, all centred. The
// tutorial itself teaches the rules, so the pop-up doesn't have to. The
// logo's symbol (WeldSymbol) on top gives it a friendly face in Weld's own
// style.
//
// WHO sees it: only true first-timers (useTutorialOffer: never finished or
// skipped it, and never played). It opens by itself once the page is open
// in the browser (never while it's built on the server, so regulars never
// see it flash). "Not now", Esc or a tap on the dimmed page remember
// "skipped", and finishing the tutorial remembers "done": either way it
// never pops up again. Anyone can still replay the tutorial from the home
// page's questions.
// =============================================================================

import { useRouter } from "next/navigation";
import { useTutorialOffer } from "@/hooks/useTutorialOffer";
import { APP_NAME } from "@/lib/brand";
import { Dialog } from "./Dialog";
import { Button, QUIET_BUTTON } from "./ui";
import { WeldSymbol } from "./WeldLogo";

export function TutorialInvite() {
  const { offer, mark } = useTutorialOffer();
  const router = useRouter();
  const skip = () => mark("skipped");

  // size "md": wide enough for "Welcome to Weld!" on one line.
  return (
    <Dialog open={offer} onClose={skip} labelledBy="tutorial-invite-title" size="md">
      <header className="flex flex-col items-center gap-3 text-center">
        <WeldSymbol className="w-24" />
        <h2 id="tutorial-invite-title" className="font-display text-headline text-balance sm:whitespace-nowrap">
          Welcome to {APP_NAME}!
        </h2>
        <p className="text-base text-balance">Try a quick practice round. It takes under a minute.</p>
      </header>

      <div className="flex flex-col items-center gap-2">
        {/* autoFocus: Enter or Space starts straight away, like the rules pop-up. */}
        <Button className="w-full" onClick={() => router.push("/tutorial")} autoFocus>
          Start the tutorial
        </Button>
        <button type="button" className={QUIET_BUTTON} onClick={skip}>
          Not now
        </button>
      </div>
    </Dialog>
  );
}
