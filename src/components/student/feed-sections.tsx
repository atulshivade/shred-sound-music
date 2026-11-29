import Link from "next/link";
import { GraduationCap, Gamepad2, Trophy } from "lucide-react";
import { HOUSES } from "@/lib/journey";
import type { House } from "@/db/schema";
import type { HouseBoard } from "@/lib/house-board";
import { OpenUploadButton } from "@/components/student/upload-sheet";
import { cn } from "@/lib/utils";

/** Soft coloured glow per house ring. */
const GLOW: Record<House, string> = {
  MELODY: "shadow-emerald-400/60",
  RHYTHM: "shadow-sky-400/60",
  HARMONY: "shadow-amber-400/60",
  TEMPO: "shadow-rose-400/60",
};

/** House Championship: four glowing house rings with % badges, plus Student of the Year / Month. */
export function HouseBanner({ board }: { board: HouseBoard }) {
  return (
    <section
      aria-label="House Championship"
      className="animate-pop-in rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#2b1d63] via-[#1e1850] to-[#151236] p-3 shadow-lg shadow-violet-950/50"
    >
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          <Trophy aria-hidden className="h-5 w-5 fill-amber-400 text-amber-400" /> House Championship
        </h2>
        <Link href="/houses" className="text-sm font-bold text-violet-300 hover:text-violet-200">
          View All →
        </Link>
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <ul className="grid flex-1 grid-cols-4 gap-1">
          {board.houses.map((h) => {
            const meta = HOUSES[h.house];
            return (
              <li key={h.house} data-testid="house-chip" className="flex flex-col items-center">
                <span
                  className={cn(
                    "relative z-10 -mb-2 rounded-full bg-gradient-to-br px-1.5 py-px text-[9px] font-black leading-tight text-white",
                    meta.ring,
                  )}
                >
                  {h.pct}%
                </span>
                <span
                  className={cn(
                    "grid h-[46px] w-[46px] place-items-center rounded-full bg-gradient-to-br p-[3px] shadow-[0_0_14px_-1px]",
                    meta.ring,
                    GLOW[h.house],
                  )}
                >
                  <span aria-hidden className="grid h-full w-full place-items-center rounded-full bg-[#0f0d26] text-[22px]">
                    {meta.emoji}
                  </span>
                </span>
                <span className="mt-1 text-[11px] font-bold text-zinc-100">{meta.name}</span>
              </li>
            );
          })}
        </ul>
        <div className="flex shrink-0 gap-2 border-l border-white/15 pl-2.5">
          <Medal
            kind="year"
            label={`Student of the Year ${board.yearLabel}`}
            winner={board.year?.name}
          />
          <Medal
            kind="month"
            label={`Student of the Month ${board.monthLabel}`}
            winner={board.month?.name}
          />
        </div>
      </div>
    </section>
  );
}

function Medal({ kind, label, winner }: { kind: "year" | "month"; label: string; winner?: string }) {
  const year = kind === "year";
  return (
    <div className="flex w-[54px] flex-col items-center" data-testid="medal" title={winner ? `${label}: ${winner}` : label}>
      <span aria-hidden className="relative z-10 -mb-2.5 text-[15px] leading-none">
        {year ? "👑" : "⭐"}
      </span>
      <span
        aria-hidden
        className={cn(
          "grid h-[42px] w-[42px] place-items-center rounded-full p-[3px] shadow-md shadow-amber-900/50",
          year ? "bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600" : "bg-gradient-to-br from-amber-100 via-orange-100 to-amber-300",
        )}
      >
        <span
          className={cn(
            "grid h-full w-full place-items-center rounded-full text-lg",
            year ? "bg-gradient-to-b from-amber-100 to-amber-300" : "bg-gradient-to-b from-white to-amber-100",
          )}
        >
          {year ? "🏆" : "🗓️"}
        </span>
      </span>
      <span className="mt-1 text-center text-[9.5px] font-semibold leading-[1.15] text-zinc-200">{label}</span>
      {winner && <span className="sr-only">Winner: {winner}</span>}
    </div>
  );
}

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 py-1 pl-1.5 pr-2.5 text-[11px] font-bold text-white backdrop-blur">
      {icon}
      {children}
    </span>
  );
}

/** Purple quiz promo — taps through to the Learn → Quizzes tab where the quiz is played. */
export function QuizPromo({ reward, ago, played }: { reward: number; ago: string; played: boolean }) {
  return (
    <section className="animate-pop-in relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#4b25c4] via-[#6d2fe0] to-[#9b3df0] px-3.5 py-3 text-white shadow-lg shadow-violet-950/40">
      <Chip icon={<Gamepad2 aria-hidden className="h-3.5 w-3.5" />}>Quiz · {ago}</Chip>
      <h2 className="mt-2 text-xl font-extrabold leading-tight">Guess the Song? 🎵</h2>
      <p className="text-xs font-medium text-white/85">Listen &amp; Pick the Correct Song</p>
      <Link
        href="/learn?tab=quizzes"
        className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-white py-2 pl-3.5 pr-4 text-sm font-bold text-[#3b1a99] shadow"
      >
        {played ? (
          "View Quiz"
        ) : (
          <>
            <span aria-hidden>▶</span> Play Quiz <span className="text-xs font-semibold text-violet-500">+{reward} pts</span>
          </>
        )}
      </Link>
      {/* Vinyl record art */}
      <div aria-hidden className="absolute -right-5 top-1/2 -translate-y-1/2">
        <div
          className="grid h-[118px] w-[118px] place-items-center rounded-full shadow-[0_0_30px_-4px_rgba(168,85,247,0.8)] ring-2 ring-fuchsia-400/60"
          style={{ background: "repeating-radial-gradient(circle, #0a0a14 0, #0a0a14 2px, #1b1b30 3px)" }}
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500">
            <span className="h-2 w-2 rounded-full bg-[#0a0a14]" />
          </span>
        </div>
        <span className="absolute -left-8 top-1 text-lg text-fuchsia-200">♪</span>
        <span className="absolute -left-3 bottom-0 text-base text-violet-200">♫</span>
        <span className="absolute right-6 -top-1 text-base text-fuchsia-200">♬</span>
      </div>
    </section>
  );
}

/** Amber challenge promo with a calendar page showing progress through the challenge. */
export function ChallengePromo({
  challengeId,
  title,
  ago,
  day,
}: {
  challengeId: string;
  title: string;
  ago: string;
  day: { current: number; total: number } | null;
}) {
  return (
    <section className="animate-pop-in relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#f08a1c] via-[#f6a623] to-[#f9c53a] px-3.5 py-3 text-white shadow-lg shadow-amber-950/40">
      <Chip icon={<Trophy aria-hidden className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />}>
        Challenge · {ago}
      </Chip>
      <h2 className="mt-2 max-w-[52%] text-xl font-extrabold leading-[1.15] drop-shadow-sm">{title}</h2>
      <p className="mt-1 text-xs font-semibold">Are you in? 🏆</p>
      <OpenUploadButton
        options={{ challengeId }}
        className="mt-2 inline-flex rounded-full bg-white px-4 py-2 text-sm font-bold text-amber-700 shadow"
      >
        Join Now
      </OpenUploadButton>
      <div aria-hidden className="absolute bottom-0 right-1 top-0 w-[44%]">
        <span className="absolute -right-1 top-1/2 -translate-y-1/2 -rotate-[18deg] text-[60px] drop-shadow-lg">🎸</span>
        <div className="absolute right-[60px] top-1/2 w-[92px] -translate-y-1/2 rotate-[7deg] overflow-hidden rounded-xl bg-violet-100 text-center shadow-xl shadow-black/30">
          <div className="flex justify-center gap-2 bg-violet-600 pb-1.5 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-1.5 w-1.5 rounded-full bg-violet-200" />
            ))}
          </div>
          <div className="pb-2 pt-1">
            <p className="text-[11px] font-black tracking-widest text-violet-700">{day ? "DAY" : "NEW"}</p>
            <p className="text-2xl font-black leading-none text-violet-950">
              {day ? (
                <>
                  {day.current}
                  <span className="text-base text-violet-600">/{day.total}</span>
                </>
              ) : (
                "🎯"
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Latest teacher lesson as a photo-backed promo (falls back to a guitar-toned gradient). */
export function LearnPromo({
  title,
  ago,
  thumbnail,
}: {
  title: string;
  ago: string;
  thumbnail: string | null;
}) {
  return (
    <section
      className="animate-pop-in relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3a2a1a] via-[#2a1f16] to-[#14100c] px-3.5 py-3 text-white shadow-lg"
      style={thumbnail ? { backgroundImage: `url(${JSON.stringify(thumbnail)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
    >
      {!thumbnail && (
        <span aria-hidden className="absolute -right-2 top-1/2 -translate-y-1/2 -rotate-[28deg] text-[92px] opacity-70">
          🎸
        </span>
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
      <div className="relative">
        <Chip icon={<GraduationCap aria-hidden className="h-3.5 w-3.5" />}>Learn · {ago}</Chip>
        <h2 className="mt-2 max-w-[70%] text-xl font-extrabold leading-tight">{title}</h2>
        <p className="text-xs font-medium text-white/85">Step by Step Guide</p>
        <Link
          href="/learn?tab=videos"
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white py-2 pl-4 pr-3.5 text-sm font-bold text-[#14100c] shadow"
        >
          Watch Now <span aria-hidden className="text-violet-600">▶</span>
        </Link>
      </div>
    </section>
  );
}
