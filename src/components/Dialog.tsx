"use client";
// =============================================================================
// Dialog — a small pop-up card over the page, in the stamp style (paper, ink
// outline, solid shadow), centred over a dimmed page. First used for the
// Daily Weld's rules.
//
// WHY the native <dialog> with showModal(): the browser does the hard parts
// for free. Focus moves into the dialog and can't Tab out of it, the page
// behind can't be clicked or read by screen readers, Esc closes it, and
// screen readers announce it as a dialog with its title (labelledBy).
//
// It's CONTROLLED: the parent decides with `open`, and `onClose` asks the
// parent to close it (Esc, a tap on the dimmed backdrop, or a button inside
// calling it). The dialog never closes itself behind the parent's back.
//
// SIZE: "sm" (the default, at most 320px) suits a list of rules; "md" (at
// most 384px) gives a big centred greeting room for its title on one line
// (the tutorial invite). Both keep a 1rem gap to the screen edges on phones.
//
// Lives in its own file (not ui.tsx) because it needs React hooks, which only
// run in the browser, while ui.tsx is also used by server-rendered pages.
//
// HIDDEN PAGES: Next.js hides a page you leave instead of unmounting it, and
// a hidden page's effects are cleaned up. The cleanup below closes the
// dialog then, so an open dialog can never block the next page.
// =============================================================================

import { type ReactNode, useEffect, useRef } from "react";
import { CARD } from "./ui";

export interface DialogProps {
  open: boolean;
  onClose: () => void; // Esc, a tap on the backdrop, or a button inside
  labelledBy: string; // the id of the dialog's title, read out by screen readers
  size?: keyof typeof DIALOG_WIDTHS; // how wide it can get (see SIZE above)
  children: ReactNode;
}

/** The widest each size gets. */
const DIALOG_WIDTHS = { sm: "max-w-xs", md: "max-w-sm" } as const;

export function Dialog({ open, onClose, labelledBy, size = "sm", children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Set while WE close the dialog (open turned false, or the page is hidden),
  // so the "close" event that follows isn't mistaken for the player closing it.
  const closingRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) {
        closingRef.current = true;
        dialog.close();
      }
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // The browser closed it (e.g. Esc): tell the parent, unless we did it.
      onClose={() => {
        if (closingRef.current) closingRef.current = false;
        else onClose();
      }}
      // The dialog's padding is on the inner div, so a click on the <dialog>
      // itself can only be a click on the dimmed backdrop around the card.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`dialog-pop m-auto w-[calc(100%-2rem)] ${DIALOG_WIDTHS[size]} p-0 text-foreground backdrop:bg-black/60 ${CARD}`}
    >
      <div className="flex flex-col gap-5 p-5">{children}</div>
    </dialog>
  );
}
