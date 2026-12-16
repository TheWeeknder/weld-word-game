// =============================================================================
// modes/page.tsx — "Other modes" ("/modes"): every mode that isn't Classic.
//   Survival, Sprint -> tap a key to start; played right here
//   Multiplayer      -> create a room, or join one with a code (/room/<CODE>)
//
// The screens are SoloGame (shared with /classic, so nothing is written
// twice); this page only puts them in the app's frame. The old /solo and
// /friends addresses lead here (redirects in next.config.ts).
// =============================================================================

import { AppShell } from "@/components/AppShell";
import { SoloGame } from "@/components/SoloGame";

export default function ModesPage() {
  return (
    <AppShell>
      <SoloGame />
    </AppShell>
  );
}
