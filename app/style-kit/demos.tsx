"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NovaDialog } from "@/components/ui/nova-dialog";
import { ReadyStamp } from "@/components/ui/ready-stamp";
import { Ribbon } from "@/components/ui/ribbon";
import { StatusPill } from "@/components/ui/status-pill";

// Sample match, for the style kit only.
export function MatchCardDemo() {
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);

  return (
    <div className="flex flex-col items-start gap-8">
      <ReadyStamp key={round} show={ready}>
        <div className="w-[min(360px,80vw)] pt-1">
          <Ribbon>Al Ahly vs Zamalek</Ribbon>
          <div className="-mt-3 flex flex-col items-center gap-2 rounded-2xl border-4 border-edge bg-white px-5 pb-5 pt-8 text-[#202d4d] shadow-[0_7px_0_var(--edge)]">
            <span className="font-display text-4xl italic font-black leading-none">2 – 1</span>
            <span className="text-sm text-[#44506e]">3 Dec · Egyptian Premier League</span>
            <StatusPill status={ready ? "ready" : "analysing"} />
          </div>
        </div>
      </ReadyStamp>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          setReady(true);
          setRound((r) => r + 1);
        }}
      >
        {ready ? "Play Ready again" : "Finish analysis"}
      </Button>
    </div>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-4">
      <Button size="sm" onClick={() => setOpen(true)}>
        Name teams
      </Button>
      {picked && <p className="text-muted-foreground">Saved: Al Ahly wore {picked}.</p>}
      <NovaDialog open={open} title="Name teams" onClose={() => setOpen(false)}>
        <p>Nova found two teams. Which shirts are Al Ahly?</p>
        <div className="flex flex-wrap gap-3">
          {[
            { label: "Red shirts", cls: "bg-[#c8102e] text-white" },
            { label: "White shirts", cls: "bg-[#f4f4f4] text-[#202d4d]" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              onClick={() => {
                setPicked(o.label.toLowerCase());
                setOpen(false);
              }}
              className={`min-h-11 flex-[1_1_140px] cursor-pointer rounded-xl border-[3px] border-edge font-semibold shadow-[0_5px_0_var(--edge)] transition-[translate,box-shadow] duration-100 active:translate-y-1 active:shadow-[0_1px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring ${o.cls}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </NovaDialog>
    </div>
  );
}
