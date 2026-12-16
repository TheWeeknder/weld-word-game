// =============================================================================
// classic/page.tsx — Classic ("/classic"): the home page's "Play classic".
// A game starts straight away (3 · 2 · 1, then play), with no clock. Exit
// shows the session summary, with Play again and Home.
//
// The game itself is SoloGame (shared with /modes, so nothing is written
// twice); this page only puts it in the app's frame.
// =============================================================================

import { AppShell } from "@/components/AppShell";
import { SoloGame } from "@/components/SoloGame";

export default function ClassicPage() {
  return (
    <AppShell>
      <SoloGame classic />
    </AppShell>
  );
}
