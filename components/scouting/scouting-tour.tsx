"use client";

import { useEffect, useState } from "react";
import { ACTIONS, EVENTS, Joyride, type Controls, type EventData, type Step, type TooltipRenderProps } from "react-joyride";
import { Coach, type CoachPose } from "@/components/coach/coach";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

// First-visit tour of the scouting module, led by the coach mascot (same pattern as
// components/coach/coach-tour.tsx). It starts by itself once; "How it works" shows it again.
// That it was seen is saved on the coach's account (scouting_tour_seen).

const step = (target: string, pose: CoachPose, title: string, content: string, extra?: Partial<Step>): Step => ({
  target,
  title,
  content,
  data: { pose },
  skipBeacon: true,
  ...extra,
});

const steps: Step[] = [
  step("body", "welcome", "Welcome to scouting!", "I'll show you how to find the player your system needs. It takes a minute.", { placement: "center" }),
  step('[data-tour="scouting-name"]', "point", "Know who you want?", "Type a name to open his profile, his strongest traits and the players most like him."),
  step('[data-tour="scouting-pitch"]', "point-down", "Or build a profile", "Start by tapping a position on the pitch: goalkeepers, defenders, midfielders or forwards."),
  step('[data-tour="scouting-search"]', "explain", "Traits and power bars", "Then tap traits from the deck. Each one gets power bars from 1 to 5: the more bars, the more it counts in the score.", { placement: "top" }),
  step('[data-tour="scouting-search"]', "clipboard", "Limits", "Pick leagues to search and compare only within them. Age, foot, height and value only remove players: they never change a score.", { placement: "top" }),
  step('[data-tour="scouting-search"]', "idea", "Read the cards", "Every result is a player card with his match score. Flip it for my scouting report: strengths, weak points and risks.", { placement: "top" }),
  step('[data-tour="scouting-replay"]', "thumbs-up", "You're ready", "Want this tour again? Press here any time."),
];

function TourTooltip({ step, index, size, isLastStep, backProps, primaryProps, skipProps, tooltipProps }: TooltipRenderProps) {
  return (
    <div
      {...tooltipProps}
      className="w-[min(420px,calc(100vw-24px))] rounded-3xl border-4 border-edge bg-white p-4 font-sans text-[#202d4d] shadow-[0_8px_0_var(--edge)]"
    >
      <div className="flex gap-3">
        <Coach pose={step.data.pose} height={200} crop="bust" />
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
          <button type="button" {...skipProps} className="mr-auto cursor-pointer font-semibold text-[#44506e] underline underline-offset-2">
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

export function ScoutingTour({ seen }: { seen: boolean }) {
  // 0 = not running. Each new number starts the tour again from the first step.
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (seen) return;
    const timer = setTimeout(() => setRun(1), 600);
    return () => clearTimeout(timer);
  }, [seen]);

  function onEvent(data: EventData, controls: Controls) {
    if (data.type === EVENTS.STEP_AFTER && data.action === ACTIONS.CLOSE) controls.skip("button_close");
    if (data.type === EVENTS.TOUR_END) {
      // If saving fails, the tour simply shows again on the next visit.
      void createClient().auth.updateUser({ data: { scouting_tour_seen: true } });
    }
  }

  return (
    <>
      <button
        type="button"
        data-tour="scouting-replay"
        onClick={() => setRun((n) => n + 1)}
        className="cursor-pointer self-start rounded-full border-[3px] border-edge bg-card px-4 py-1 text-sm font-semibold text-card-foreground shadow-[0_4px_0_var(--edge)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        How it works
      </button>
      {run > 0 && (
        <Joyride
          key={run}
          run
          continuous
          scrollToFirstStep
          steps={steps}
          tooltipComponent={TourTooltip}
          onEvent={onEvent}
          options={{ overlayClickAction: false, overlayColor: "#0e1629b3", spotlightRadius: 20, zIndex: 1000 }}
        />
      )}
    </>
  );
}
