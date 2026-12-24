// KRIYAAVID Circuit Lab — shared modal helper (Device-29 lane C).
// One focus contract for every dialog (export, hard-block, inspector,
// guided device steps): focus moves in on open (safest control first),
// Tab/Shift+Tab cycle only inside, Esc cancels from any inner focus,
// and focus restores to the opener on close. Background is inert.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · contact for price. HOLD unpublished.

import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusablesIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

export interface ModalProps {
  label: string;
  describedBy?: string;
  alert?: boolean;
  /** CSS selector for the safest first-focus control inside. */
  initialFocus?: string;
  wide?: boolean;
  onClose(): void;
  children?: ReactNode;
}

export function Modal({ label, describedBy, alert, initialFocus, wide, onClose, children }: ModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<Element | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    openerRef.current = document.activeElement;
    const box = boxRef.current;
    if (!box) return;
    // Inert background: everything outside the dialog stops taking
    // focus/clicks while it is open; restored exactly on close.
    const inerted: HTMLElement[] = [];
    let node: HTMLElement | null = box;
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement;
      if (parent) {
        for (const sib of Array.from(parent.children)) {
          if (sib !== node && sib instanceof HTMLElement && !sib.hasAttribute("inert")) {
            sib.setAttribute("inert", "");
            inerted.push(sib);
          }
        }
      }
      node = parent;
    }
    const first =
      (initialFocus ? box.querySelector<HTMLElement>(initialFocus) : null) ??
      focusablesIn(box)[0] ??
      box;
    first.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusablesIn(box);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const firstEl = items[0] as HTMLElement;
      const lastEl = items[items.length - 1] as HTMLElement;
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === firstEl || !box.contains(active))) {
        e.preventDefault();
        lastEl.focus({ preventScroll: true });
      } else if (!e.shiftKey && (active === lastEl || !box.contains(active))) {
        e.preventDefault();
        firstEl.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      for (const el of inerted) el.removeAttribute("inert");
      const opener = openerRef.current as HTMLElement | null;
      if (opener && document.contains(opener) && typeof opener.focus === "function") {
        opener.focus({ preventScroll: true });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lab-modal-backdrop fixed inset-0 z-[70] flex items-end justify-center bg-[#0a1c40]/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-4">
      <div
        ref={boxRef}
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-label={label}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`lab-modal panel-scroll max-h-[94dvh] w-full ${wide ? "max-w-3xl" : "max-w-lg"} overflow-y-auto rounded-t-3xl border border-[#dbe1ec] bg-[var(--surface)] p-5 shadow-[0_24px_60px_rgba(10,28,64,0.35)] sm:rounded-3xl`}
      >
        {children}
      </div>
    </div>
  );
}
