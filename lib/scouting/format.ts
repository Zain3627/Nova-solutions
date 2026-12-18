// Small display helpers shared by the scouting pages (client and server).

import type { Position } from "./types";

export const POSITION_LABELS: Record<Position, string> = { G: "Goalkeeper", D: "Defender", M: "Midfielder", F: "Forward" };
export const POSITION_PLURAL: Record<Position, string> = { G: "Goalkeepers", D: "Defenders", M: "Midfielders", F: "Forwards" };

// €12.5M / €800k / unknown (as the Streamlit demo writes it).
export function euro(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "unknown";
  return value >= 1e6 ? `€${(value / 1e6).toFixed(1)}M` : `€${Math.round(value / 1e3)}k`;
}

// Lower case without accents, so "guler" finds "Güler".
export function plain(text: string): string {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function seasonLabel(season: number): string {
  return `${season}/${String(season + 1).slice(-2)}`;
}

// Two letters for a badge when a club has no logo: "Al-Ahli" -> "AA".
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} -]/gu, "").split(/[\s-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 3)).toUpperCase();
}

// The weights inside the database function similar_players.
export const SIMILARITY_WEIGHTS = { player: 0.3823, team: 0.3873, league: 0.2304 } as const;

// The same weights as slider positions (percent) for the similarity tuner.
export const DEFAULT_WEIGHTS: [number, number, number] = [38, 39, 23];
