// =============================================================================
// tutorial/page.tsx — the first-time tutorial ("/tutorial"): three quick
// pairs with Weld's help, no clock. Reached from the home page's pop-up
// (first-time players) or its questions (anyone).
//
// This file is just the frame (the browser tab's title). The tutorial runs
// in the browser, in TutorialGame: it needs the word lists to check answers.
// =============================================================================

import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { TutorialGame } from "@/components/TutorialGame";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Tutorial · ${APP_NAME}` };

export default function TutorialPage() {
  return (
    <AppShell>
      <TutorialGame />
    </AppShell>
  );
}
