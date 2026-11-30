"use client";

import { useState } from "react";
import { Bookmark, Clock, Download, Lock } from "lucide-react";
import { AccessBadge } from "@/components/student/learn-ui";
import { PLAYER_W, unit } from "@/lib/learn-units";
import { cn } from "@/lib/utils";

const u = unit(PLAYER_W);

const TABS = ["Video", "Notes", "Tips"] as const;
type Tab = (typeof TABS)[number];

/** Video / Notes / Tips switcher and the lesson card under the player. */
export function LessonTabs({
  title,
  access,
  levelName,
  minutes,
  description,
  notesUrl,
  tips,
  emoji,
}: {
  title: string;
  access: "FREE" | "PAID";
  levelName: string;
  minutes: string | null;
  description: string | null;
  notesUrl: string | null;
  tips: string[];
  emoji: string;
}) {
  const [tab, setTab] = useState<Tab>("Video");
  return (
    <>
      <div
        role="tablist"
        aria-label="Lesson sections"
        className="grid grid-cols-3 border border-white/5 bg-white/[0.04]"
        style={{ marginTop: u(15), gap: u(8), padding: `${u(7)} ${u(9)}`, borderRadius: u(12) }}
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-full font-bold transition-colors",
              t === tab ? "bg-[#7b1ffb] text-white shadow-lg shadow-violet-700/50" : "bg-white/[0.08] text-zinc-100 hover:bg-white/15",
            )}
            style={{ height: u(26), fontSize: u(9.7) }}
          >
            {t}
          </button>
        ))}
      </div>

      <section
        className="border border-white/10 bg-white/[0.05]"
        style={{ marginTop: u(3), borderRadius: u(11), padding: `${u(11)} ${u(8)} ${u(10)}` }}
      >
        <h2 className="flex items-center font-extrabold leading-tight" style={{ fontSize: u(10.7), gap: u(7) }}>
          <span aria-hidden style={{ fontSize: u(16) }}>{emoji}</span> {title}
        </h2>
        <div className="flex flex-wrap items-center" style={{ marginTop: u(8), gap: u(6) }}>
          <AccessBadge access={access} u={u} height={15} font={7.5} />
          <span
            className="inline-flex items-center bg-violet-500/25 font-bold text-violet-200 ring-1 ring-violet-400/20"
            style={{ height: u(15), padding: `0 ${u(7)}`, borderRadius: u(8), fontSize: u(7.5), gap: u(3) }}
          >
            <Lock aria-hidden style={{ width: u(7), height: u(7) }} /> {levelName}
          </span>
          {minutes && (
            <span
              className="inline-flex items-center bg-white/[0.08] font-bold text-zinc-200"
              style={{ height: u(15), padding: `0 ${u(7)}`, borderRadius: u(8), fontSize: u(7.5), gap: u(3) }}
            >
              <Clock aria-hidden style={{ width: u(8), height: u(8) }} /> {minutes}
            </span>
          )}
        </div>

        {tab === "Video" && (
          <>
            <p className="text-zinc-200" style={{ marginTop: u(8), fontSize: u(10.5), lineHeight: u(14) }}>
              {description ?? "Watch the lesson, then practise along with the video."}
            </p>
            <NotesButton url={notesUrl} />
          </>
        )}
        {tab === "Notes" && (
          <div>
            <p className="text-zinc-300" style={{ marginTop: u(8), fontSize: u(10.5), lineHeight: u(14) }}>
              {notesUrl ? "Your teacher attached printable notes for this lesson." : "There are no notes for this lesson yet."}
            </p>
            <NotesButton url={notesUrl} />
          </div>
        )}
        {tab === "Tips" && (
          <ul className="text-zinc-200" style={{ marginTop: u(8), display: "grid", gap: u(6), fontSize: u(10.5), lineHeight: u(14) }}>
            {tips.map((t) => (
              <li key={t} className="flex" style={{ gap: u(6) }}>
                <span aria-hidden className="text-violet-300">✦</span> {t}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function NotesButton({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center bg-gradient-to-r from-violet-600 to-purple-500 font-extrabold text-white shadow-lg shadow-violet-900/40"
      style={{ marginTop: u(9), height: u(30), borderRadius: u(9), fontSize: u(11.5), gap: u(6) }}
    >
      <Download aria-hidden style={{ width: u(13), height: u(13) }} /> Download Notes (PDF)
    </a>
  );
}

export function BookmarkButton() {
  const [saved, setSaved] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Bookmark lesson"}
      onClick={() => setSaved((s) => !s)}
      className="grid place-items-center text-white"
      style={{ width: u(24), height: u(24) }}
    >
      <Bookmark className={cn(saved && "fill-violet-400 text-violet-400")} style={{ width: u(15), height: u(17) }} />
    </button>
  );
}
