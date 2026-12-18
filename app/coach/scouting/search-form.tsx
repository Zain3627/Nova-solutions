"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { POSITION_LABELS, plain } from "@/lib/scouting/format";
import type { Position } from "@/lib/scouting/types";

// Quick search: type a name, pick the player, open his profile and similar players.
// The season's player list is downloaded once (on first focus) and filtered right here as
// the coach types: no request per keystroke, so suggestions appear instantly.

type Entry = [number, string, string, Position, string | null]; // id, name, team, position, logo
type Indexed = { entry: Entry; name: string };

const lists = new Map<number, Promise<Indexed[]>>();

function loadList(season: number): Promise<Indexed[]> {
  let list = lists.get(season);
  if (!list) {
    list = fetch(`/api/scouting/players/index?season=${season}`)
      .then((res) => (res.ok ? res.json() : { players: [] }))
      .then((data: { players: Entry[] }) => data.players.map((entry) => ({ entry, name: plain(entry[1]) })));
    list.catch(() => lists.delete(season));
    lists.set(season, list);
  }
  return list;
}

const MAX_SUGGESTIONS = 8;

export function ScoutingSearchForm({ season, placeholder = "Find a player by name, e.g. Salah" }: { season: number; placeholder?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [players, setPlayers] = useState<Indexed[] | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  function prepare() {
    if (players === null) loadList(season).then(setPlayers, () => setPlayers([]));
  }

  const words = plain(name).split(/\s+/).filter(Boolean);
  const typed = name.trim().length >= 2;
  const shown = useMemo(() => {
    if (!typed || !players) return [];
    const found: Entry[] = [];
    for (const p of players) {
      if (words.every((w) => p.name.includes(w))) {
        found.push(p.entry);
        if (found.length === MAX_SUGGESTIONS) break; // the list is ordered by minutes played
      }
    }
    return found;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, name]);

  function openProfile(entry: Entry | undefined) {
    if (!entry) return;
    setOpen(false);
    router.push(`/coach/scouting/player/${entry[0]}?season=${season}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    openProfile(shown[activeIndex >= 0 ? activeIndex : 0]);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || shown.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, shown.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div data-tour="scouting-name" className="relative w-full max-w-xl">
      <form onSubmit={handleSubmit} autoComplete="off" role="search" className="flex items-center gap-2 rounded-2xl border-4 border-edge bg-white p-1.5 pl-4 shadow-[0_6px_0_var(--edge)]">
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#202d4d" strokeWidth="3" strokeLinecap="round">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
            prepare();
          }}
          onFocus={() => {
            setOpen(true);
            prepare();
          }}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={handleKeyDown}
          aria-label="Player name"
          role="combobox"
          aria-expanded={open && shown.length > 0}
          aria-controls="scouting-suggestions"
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent py-2 text-lg font-semibold text-[#202d4d] placeholder:text-[#6b7590] focus:outline-none"
        />
      </form>

      {open && typed && (shown.length > 0 || players === null) && (
        <ul id="scouting-suggestions" role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border-4 border-edge bg-white text-[#202d4d] shadow-[0_6px_0_var(--edge)]">
          {players === null && <li className="px-4 py-3 text-sm font-semibold text-[#44506e]">Loading players…</li>}
          {shown.map((entry, i) => (
            <li key={entry[0]} role="option" aria-selected={i === activeIndex}>
              <button
                type="button"
                onMouseDown={(event) => {
                  event.preventDefault();
                  openProfile(entry);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-[#f2f4f8] ${i === activeIndex ? "bg-[#f2f4f8]" : ""}`}
              >
                <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-edge bg-white">
                  {entry[4] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry[4]} alt="" className="size-6 object-contain" />
                  ) : (
                    <span aria-hidden>⚽</span>
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-bold">{entry[1]}</span>
                  <small className="truncate text-[#44506e]">
                    {POSITION_LABELS[entry[3]]} · {entry[2]}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && typed && players !== null && shown.length === 0 && (
        <p className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border-4 border-edge bg-white px-4 py-3 text-sm font-semibold text-[#44506e] shadow-[0_6px_0_var(--edge)]">
          No player called “{name.trim()}” this season.
        </p>
      )}
    </div>
  );
}
