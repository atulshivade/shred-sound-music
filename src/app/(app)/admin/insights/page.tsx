import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import {
  getFeedbackHistory,
  getHouseStandings,
  getLeaders,
  getProgressOverview,
  getSchoolSummary,
  loadSchool,
} from "@/lib/teacher-data";
import { HOUSES, JOURNEY_LEVELS } from "@/lib/journey";
import { cn } from "@/lib/utils";
import { StudentAvatar } from "@/components/student/avatar";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { ProgressBar, SectionHeader, StatTile } from "@/components/teacher/ui";
import { ProgressOverviewCard } from "@/components/teacher/progress-overview";
import { FeedbackHistoryList } from "@/components/teacher/feedback-history";
import { AssignHousesButton } from "@/components/teacher/assign-houses";
import { compactNumber, instrumentName } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const [{ range }] = await Promise.all([searchParams, requireAdmin()]);
  const months = range === "6" ? 6 : 3;
  const [{ roster }, summary, overview, houses, leaders, feedback] = await Promise.all([
    loadSchool(),
    getSchoolSummary(),
    getProgressOverview(months),
    getHouseStandings(),
    getLeaders(),
    getFeedbackHistory({ limit: 20 }),
  ]);
  const leaderboard = [...roster].sort((a, b) => b.points - a.points).slice(0, 10);
  const perLevel = JOURNEY_LEVELS.map((lvl) => ({
    lvl,
    count: roster.filter((s) => (s.journey.allComplete ? lvl.level === 6 : s.journey.current.level === lvl.level)).length,
  }));
  const maxLevelCount = Math.max(1, ...perLevel.map((p) => p.count));
  const sortedHouses = [...houses.standings].sort((a, b) => b.points - a.points);

  return (
    <div className="space-y-6">
      <PageTitle title="Insights" subtitle="How the school is progressing" />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon="👥" value={summary.totalStudents} label="Students" />
        <StatTile icon="⏳" value={summary.pendingReviews} label="Waiting Review" />
        <StatTile icon="⭐" value={summary.needsAttention} label="Need Attention" />
        <StatTile icon="🎬" value={summary.totalPerformances} label="Performances" />
      </section>

      <ProgressOverviewCard
        overview={overview}
        right={
          <span className="flex gap-1 rounded-full bg-white/[0.06] p-1">
            {[3, 6].map((m) => (
              <Link
                key={m}
                href={m === 3 ? "/admin/insights" : "/admin/insights?range=6"}
                scroll={false}
                aria-current={months === m ? "true" : undefined}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-black",
                  months === m ? "bg-fuchsia-600 text-white" : "text-violet-100/75 hover:text-white",
                )}
              >
                {m}M
              </Link>
            ))}
          </span>
        }
      />

      <section id="houses" className="t-card scroll-mt-20 p-4">
        <SectionHeader icon="🏆" title="House Championship" right={<AssignHousesButton unassigned={houses.unassigned} />} />
        <ul className="space-y-3">
          {sortedHouses.map((h, i) => {
            const meta = HOUSES[h.house];
            return (
              <li key={h.house} className="flex items-center gap-3">
                <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xl", meta.ring)}>
                  {meta.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between text-sm">
                    <span className="font-black">
                      {i === 0 && h.points > 0 ? "👑 " : ""}
                      {meta.name}
                      <span className="ml-1 text-xs font-semibold text-violet-200/60">
                        {h.members} member{h.members === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className={cn("font-black", meta.text)}>{compactNumber(h.points)} pts</span>
                  </span>
                  <ProgressBar value={h.pct / 100} tone={i === 0 ? "gold" : "violet"} label={`${meta.name} house points`} className="mt-1" />
                </span>
              </li>
            );
          })}
        </ul>
        {houses.unassigned > 0 && (
          <p className="mt-3 text-xs text-violet-200/70">
            {houses.unassigned} student{houses.unassigned === 1 ? " has" : "s have"} no house yet. Assign them one by one
            from their profile, or balance them automatically.
          </p>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3">
        {[
          { label: `Student of the Month · ${leaders.monthLabel}`, data: leaders.month, emoji: "📅" },
          { label: `Student of the Year · ${leaders.yearLabel}`, data: leaders.year, emoji: "🏆" },
        ].map((x) => (
          <div key={x.label} className="t-tile flex flex-col items-center gap-1 px-3 py-4 text-center">
            <span aria-hidden className="text-2xl">{x.emoji}</span>
            <span className="text-[11px] font-bold text-amber-200">{x.label}</span>
            {x.data ? (
              <Link href={`/admin/students/${x.data.student.id}`} className="flex flex-col items-center gap-1 hover:opacity-90">
                <StudentAvatar id={x.data.student.id} name={x.data.student.name} size="md" ring />
                <span className="text-sm font-black">{x.data.student.name}</span>
                <span className="text-xs text-violet-200/75">+{compactNumber(x.data.points)} pts</span>
              </Link>
            ) : (
              <span className="text-xs text-violet-200/60">No points earned yet</span>
            )}
          </div>
        ))}
      </section>

      <section>
        <SectionHeader icon="🥇" title="Leaderboard" href="/admin/students" linkLabel="All students" />
        {leaderboard.length === 0 ? (
          <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">No students yet.</p>
        ) : (
          <ol className="t-card divide-y divide-white/5">
            {leaderboard.map((s, i) => (
              <li key={s.id}>
                <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.04]">
                  <span
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black",
                      i === 0 ? "bg-amber-400 text-amber-950" : i === 1 ? "bg-slate-300 text-slate-900" : i === 2 ? "bg-orange-400 text-orange-950" : "bg-white/10",
                    )}
                  >
                    {i + 1}
                  </span>
                  <StudentAvatar id={s.id} name={s.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black">
                      {s.name} {s.house ? HOUSES[s.house].emoji : ""}
                    </span>
                    <span className="block text-[11px] text-violet-200/65">
                      {instrumentName(s.instrument)} · Level {s.journey.current.level}
                    </span>
                  </span>
                  <span className="font-black text-amber-300">{compactNumber(s.points)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="t-card p-4">
        <SectionHeader icon="🪜" title="Students per Level" href="/admin/levels" linkLabel="Levels" />
        <ul className="space-y-2">
          {perLevel.map(({ lvl, count }) => (
            <li key={lvl.level} className="flex items-center gap-3 text-sm">
              <span className="w-28 shrink-0 font-bold">
                L{lvl.level} · {lvl.name}
              </span>
              <ProgressBar value={count / maxLevelCount} tone="violet" label={`Students on level ${lvl.level}`} className="flex-1" />
              <span className="w-6 text-right font-black">{count}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="feedback" className="scroll-mt-20">
        <SectionHeader icon="💬" title="Teacher Feedback History" />
        <FeedbackHistoryList items={feedback} />
      </section>
    </div>
  );
}
