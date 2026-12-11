"use client";

// Pop-up box with a coloured title strip and a round close button
// (Website.pdf decision 54). Built on the browser's own <dialog>, which
// keeps keyboard focus inside and closes with the Esc key.

import { useEffect, useRef } from "react";

type NovaDialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

export function NovaDialog({ open, title, onClose, children }: NovaDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="nova-dialog-title"
      className="m-auto w-[min(440px,calc(100%-32px))] overflow-hidden rounded-[18px] border-4 border-edge bg-white p-0 text-[#202d4d] shadow-[0_7px_0_var(--edge)] backdrop:bg-[#0e1629]/70"
    >
      <div className="flex items-center justify-between gap-3 border-b-4 border-edge bg-primary py-1.5 pl-5 pr-2.5">
        <h2
          id="nova-dialog-title"
          className="font-display text-2xl italic font-black text-white [text-shadow:0_2px_0_var(--edge)]"
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 cursor-pointer place-items-center rounded-full border-[3px] border-edge bg-ready shadow-[0_4px_0_var(--edge)] transition-[translate,box-shadow] duration-100 active:translate-y-1 active:shadow-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
            <path d="M3 3 L15 15 M15 3 L3 15" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="flex flex-col gap-3 px-5 pb-5 pt-4">{children}</div>
    </dialog>
  );
}
