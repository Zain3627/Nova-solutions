// Small status label on a match card. Colours from Website.pdf decision 18:
// sky blue = Analysing, pitch green = Ready. Words from decision 46.

export type MatchStatus =
  | "uploading"
  | "uploaded"
  | "analysing"
  | "name_teams"
  | "ready"
  | "failed"
  | "nova_fixing";

const look: Record<MatchStatus, { text: string; cls: string }> = {
  uploading: { text: "Uploading", cls: "bg-white text-[#202d4d]" },
  uploaded: { text: "Uploaded", cls: "bg-white text-[#202d4d]" },
  analysing: { text: "Analysing", cls: "bg-analysing text-white" },
  name_teams: { text: "Name teams", cls: "bg-primary text-white" },
  ready: { text: "Ready", cls: "bg-ready text-edge" },
  failed: { text: "Failed - try again", cls: "bg-[#c8102e] text-white" },
  nova_fixing: { text: "Nova is fixing this", cls: "bg-[#f2c230] text-edge" },
};

export function StatusPill({ status }: { status: MatchStatus }) {
  const s = look[status];
  return (
    <span className={`inline-block rounded-full border-2 border-edge px-3 py-0.5 text-sm font-semibold ${s.cls}`}>
      {s.text}
    </span>
  );
}
