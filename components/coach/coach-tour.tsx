"use client";

import { useEffect, useState } from "react";
import { ACTIONS, EVENTS, Joyride, type EventData, type Controls, type Step, type TooltipRenderProps } from "react-joyride";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { Coach, type CoachPose } from "./coach";

// First-visit tour of the coach home. It starts by itself once; "Replay tour"
// shows it again. Targets are the data-tour="..." attributes on the page and
// in the side menu. That it was seen is saved on the coach's account.

const step = (target: string, pose: CoachPose, title: string, content: string, extra?: Partial<Step>): Step => ({
  target,
  title,
  content,
  data: { pose },
  skipBeacon: true,
  ...extra,
});

const steps: Step[] = [
  step("body", "welcome", "Welcome, coach!", "I'll show you around. It takes less than a minute.", { placement: "center" }),
  step('[data-tour="upload"]', "point-up", "Upload a match", "Start here: upload the video of a full match for Nova's analysis."),
  step('[data-tour="suites"]', "explain", "Your two workspaces", "Scouting finds players. Tactical analysis breaks down your matches."),
  step('[data-tour="opponents"]', "idea", "Know your opponent", "Pick a team here and build a report before you play them."),
  step('[data-tour="replay"]', "thumbs-up", "You're ready", "Want to see this again? Press this button any time."),
];

function CoachTooltip({ step, index, size, isLastStep, backProps, primaryProps, skipProps, tooltipProps }: TooltipRenderProps) {
  return (
    <div
      {...tooltipProps}
      className="w-[min(420px,calc(100vw-24px))] rounded-3xl border-4 border-edge bg-white p-4 font-sans text-[#202d4d] shadow-[0_8px_0_var(--edge)]"
    >
      <div className="flex gap-3">
        <Coach pose={step.data.pose} height={220} crop="bust" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm font-semibold text-[#44506e]">
            {index + 1} of {size}
          </span>
          <h2 className="font-display text-2xl italic font-black leading-tight">{step.title}</h2>
          <p aria-live="polite">{step.content}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        {!isLastStep && (
          <button
            type="button"
            {...skipProps}
            className="mr-auto cursor-pointer font-semibold text-[#44506e] underline underline-offset-2"
          >
            Skip tour
          </button>
        )}
        {index > 0 && (
          <Button {...backProps} variant="secondary" size="sm">
            Back
          </Button>
        )}
        <Button {...primaryProps} size="sm">
          {isLastStep ? "Done" : "Next"}
        </Button>
      </div>
    </div>
  );
}

export function CoachTour({ seen }: { seen: boolean }) {
  // 0 = not running. Each new number starts the tour again from the first step.
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (seen) return;
    const timer = setTimeout(() => setRun(1), 600);
    return () => clearTimeout(timer);
  }, [seen]);

  function onEvent(data: EventData, controls: Controls) {
    // Escape ends the whole tour instead of moving on one step.
    if (data.type === EVENTS.STEP_AFTER && data.action === ACTIONS.CLOSE) controls.skip("button_close");
    if (data.type === EVENTS.TOUR_END) {
      // If saving fails, the tour simply shows again on the next visit.
      void createClient().auth.updateUser({ data: { coach_tour_seen: true } });
    }
  }

  return (
    <>
      <button
        type="button"
        data-tour="replay"
        onClick={() => setRun((n) => n + 1)}
        className="cursor-pointer self-start rounded-full border-[3px] border-edge bg-card px-4 py-1 text-sm font-semibold text-card-foreground shadow-[0_4px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        Replay tour
      </button>
      {run > 0 && (
        <Joyride
          key={run}
          run
          continuous
          scrollToFirstStep
          steps={steps}
          tooltipComponent={CoachTooltip}
          onEvent={onEvent}
          options={{ overlayClickAction: false, overlayColor: "#0e1629b3", spotlightRadius: 20, zIndex: 1000 }}
        />
      )}
    </>
  );
}
