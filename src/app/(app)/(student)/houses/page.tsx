import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { HOUSES } from "@/lib/journey";
import { getHouseBoard, getHouseRosters, getMyHouse } from "@/lib/house-board";
import { PageHeader } from "@/components/student/page-header";
import { firstName } from "@/components/student/visuals";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const MEDALS = ["🥇", "🥈", "🥉"];

export default async function HousesPage() {
  const { user } = await requireUser();
  const [board, rosters, myHouse] = await Promise.all([
    getHouseBoard(),
    getHouseRosters(),
    getMyHouse(user.id),
  ]);
  const ranked = [...board.houses].sort((a, b) => b.points - a.points);

  return (
    <>
      <PageHeader title="🏆 House Championship" />
      <div className="space-y-4 px-4 pb-6">
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: `Student of the Year ${board.yearLabel}`, leader: board.year },
            { label: `Student of the Month ${board.monthLabel}`, leader: board.month },
          ].map((m) => (
            <div key={m.label} className="rounded-3xl border border-amber-400/20 bg-amber-400/[0.07] p-4 text-center">
              <span aria-hidden className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-amber-500 text-2xl">
                🏅
              </span>
              <p className="mt-2 text-[11px] font-extrabold uppercase tracking-wide text-zinc-400">{m.label}</p>
              <p className="mt-1 truncate text-lg font-black text-amber-300">
                {m.leader ? firstName(m.leader.name) : "—"}
              </p>
              {m.leader && <p className="text-xs font-bold text-zinc-400">{m.leader.points} pts</p>}
            </div>
          ))}
        </div>

        <ol className="space-y-3">
          {ranked.map((h, i) => {
            const meta = HOUSES[h.house];
            const top = rosters[h.house] ?? [];
            const mine = myHouse === h.house;
            return (
              <li
                key={h.house}
                className={cn(
                  "rounded-3xl border bg-[#17171f] p-4",
                  mine ? "border-violet-500/60" : "border-white/5",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-lg font-black text-zinc-400">{i + 1}</span>
                  <span className={cn("grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br p-[3px]", meta.ring)}>
                    <span aria-hidden className="grid h-full w-full place-items-center rounded-full bg-[#14141c] text-2xl">
                      {meta.emoji}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-black", meta.text)}>
                      <span>{meta.name}</span>
                      {mine && <span className="ml-2 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] text-white">Your house</span>}
                    </p>
                    <p className="text-xs font-bold text-zinc-400">
                      {h.points.toLocaleString("en-US")} pts · {h.members} {h.members === 1 ? "student" : "students"}
                    </p>
                  </div>
                  <span className="text-lg font-black">{h.pct}%</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={cn("h-full rounded-full bg-gradient-to-r", meta.ring)} style={{ width: `${h.pct}%` }} />
                </div>
                {top.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {top.map((s, idx) => (
                      <li key={s.id} className="flex items-center justify-between text-sm">
                        <span className="font-bold">
                          <span aria-hidden className="mr-2">{MEDALS[idx]}</span>
                          {firstName(s.name)}
                        </span>
                        <span className="font-black text-zinc-400">{s.points} pts</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
        <Link href="/feed" className="glass-btn block rounded-2xl py-3 text-center text-sm font-black">
          ← Back to Home
        </Link>
      </div>
    </>
  );
}
