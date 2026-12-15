"use client";

import Image from "next/image";
import { useState } from "react";

// The Nova coach mascot. Each pose is one picture in public/coach/, all the same
// size with the feet in the same spot. If he moves to Rive later, only this file
// has to change.

export type CoachPose =
  | "welcome"
  | "thinking"
  | "neutral"
  | "laptop"
  | "point"
  | "explain"
  | "celebrate"
  | "confused"
  | "stop"
  | "thumbs-up"
  | "idea"
  | "point-up"
  | "point-down"
  | "whistle"
  | "watch"
  | "clipboard"
  | "encourage"
  | "cover-eyes"
  | "shrug"
  | "yawn"
  | "coffee"
  | "female-crossed"
  | "female-wave";

// The waves: these poses are cut in two, and only the hand turns at the wrist.
const waving: Partial<Record<CoachPose, { wrist: string }>> = {
  welcome: { wrist: "22.8% 28%" },
  "female-wave": { wrist: "18.3% 32.2%" },
};

// Some poses have a second picture, identical except for the eyes or mouth.
// Swapping to it and back makes him blink or talk (see globals.css).
const secondFrames: Partial<Record<CoachPose, { file: string; motion: "blink" | "talk" }>> = {
  neutral: { file: "neutral-blink", motion: "blink" },
  explain: { file: "explain-talk", motion: "talk" },
};

// Size of the files in public/coach/.
const WIDTH = 602;
const HEIGHT = 900;

type CoachProps = {
  pose: CoachPose;
  /** Height on screen in pixels of the whole figure. */
  height?: number;
  /** "bust" shows him from the waist up. */
  crop?: "full" | "bust";
  /** Mirror him, e.g. to point left. */
  mirrored?: boolean;
  className?: string;
};

export function Coach({ pose, height = 220, crop = "full", mirrored = false, className = "" }: CoachProps) {
  const width = Math.round((height * WIDTH) / HEIGHT);
  const second = secondFrames[pose];
  // Remember the pose before this one, so the two can cross-fade.
  const [shown, setShown] = useState<{ pose: CoachPose; before: CoachPose | null }>({ pose, before: null });
  if (shown.pose !== pose) setShown({ pose, before: shown.pose });
  const wave = waving[pose];
  const picture = (file: string, motionClass = "", style?: React.CSSProperties) => (
    <Image
      src={`/coach/${file}.webp`}
      alt=""
      width={width}
      height={height}
      loading="eager"
      className={`${mirrored ? "-scale-x-100" : ""} ${motionClass}`}
      style={style}
    />
  );
  const figure = (
    <div
      className={`shrink-0 overflow-hidden ${crop === "full" ? "relative" : className}`}
      style={{ width, height: crop === "bust" ? Math.round(height * 0.55) : height }}
    >
      <div className="relative">
        {shown.before && (
          <div key={`before-${shown.before}-${pose}`} aria-hidden className="nova-coach-leave absolute inset-0">
            {picture(shown.before)}
          </div>
        )}
        {/* key: the entrance plays again each time the pose changes */}
        <div key={pose} className="nova-coach-enter">
          <div className="relative">
            {wave ? (
              <>
                {picture(`${pose}-hand`, "nova-coach-wave", { transformOrigin: wave.wrist })}
                <div className="absolute inset-0">{picture(`${pose}-body`)}</div>
              </>
            ) : (
              <>
                {picture(pose, second ? `nova-coach-${second.motion}-first` : "")}
                {second && <div className="absolute inset-0">{picture(second.file, `nova-coach-${second.motion}-second`)}</div>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
  if (crop !== "full") return figure;

  // Whole figure: stand him on a patch of grass.
  return (
    <div className={`relative isolate shrink-0 ${className}`} style={{ paddingBottom: Math.round(height * 0.025) }}>
      <span
        aria-hidden
        className="nova-grass absolute bottom-0 left-[2%] -z-10 w-[96%] rounded-[50%] border-[3px] border-edge"
        style={{ height: Math.max(14, Math.round(height * 0.09)) }}
      />
      {figure}
    </div>
  );
}

// The coach with a speech bubble. The words are real text, so the picture
// itself stays hidden from screen readers.
export function CoachSays({
  children,
  layout = "row",
  ...coach
}: CoachProps & { children: React.ReactNode; layout?: "row" | "column" }) {
  const column = layout === "column";
  return (
    <div className={column ? "flex flex-col items-center gap-4" : "flex items-end gap-4"}>
      <Coach {...coach} />
      <div
        className={[
          "relative rounded-2xl border-4 border-edge bg-white px-4 py-3 font-semibold text-[#202d4d] shadow-[0_5px_0_var(--edge)]",
          column ? "order-first max-w-60 text-center" : "mb-4 max-w-sm",
        ].join(" ")}
      >
        <span
          aria-hidden
          className={[
            "absolute size-4 rotate-45 border-edge bg-white",
            column ? "-bottom-[10px] left-1/2 -ml-2 border-b-4 border-r-4" : "-left-[10px] bottom-4 border-b-4 border-l-4",
          ].join(" ")}
        />
        {children}
      </div>
    </div>
  );
}
