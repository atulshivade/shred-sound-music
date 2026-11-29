import Link from "next/link";
import { Lock } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadSchool } from "@/lib/teacher-data";
import { JOURNEY_LEVELS } from "@/lib/journey";
import { cn } from "@/lib/utils";
import { StudentAvatar } from "@/components/student/avatar";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { ProgressBar, SectionHeader } from "@/components/teacher/ui";

export const dynamic = "force-dynamic";

export default async function LevelsPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  const [{ student: studentId }] = await Promise.all([searchParams, requireAdmin()]);
  const { roster } = await loadSchool();
  const focus = studentId ? roster.find((s) => s.id === studentId) ?? null : null;

  // Students "on" a level are the ones currently working through it.
  const onLevel = new Map<number, typeof roster>();
  for (const s of roster) {
    const lvl = s.journey.current.level;
    onLevel.set(lvl, [...(onLevel.get(lvl) ?? []), s]);
  }

  return (
    <div className="space-y-5">
      <PageTitle title="Levels" back={focus ? `/admin/students/${focus.id}` : "/admin"} />

      <section className="grad-teacher-hero relative overflow-hidden rounded-3xl p-5 pr-28 shadow-xl shadow-fuchsia-950/40">
        <span aria-hidden className="pointer-events-none absolute -right-1 top-1/2 -translate-y-1/2 text-[5.5rem] drop-shadow-[0_0_25px_rgb(251_191_36/0.6)]">
          🏆
        </span>
        <h2 className="text-2xl font-black leading-tight">Level Up Your Music Journey!</h2>
        <p className="mt-1 text-sm text-fuchsia-100/90">
          Complete tasks, unlock the next level and earn amazing rewards.
        </p>
      </section>

      {focus && (
        <section className="t-card flex items-center gap-3 p-4">
          <StudentAvatar id={focus.id} name={focus.name} size="lg" ring />
          <div className="min-w-0 flex-1">
            <p className="truncate font-black">{focus.name}</p>
            <p className="text-xs text-violet-200/75">
              {focus.journey.allComplete
                ? "Every level complete 🎉"
                : `Working on Level ${focus.journey.current.level} · ${focus.journey.doneCount}/${focus.journey.totalCount} tasks`}
            </p>
            <div className="mt-2">
              <ProgressBar value={focus.journey.fractional} tone="gold" label="Current level progress" />
            </div>
          </div>
        </section>
      )}

      <ol className="relative space-y-3 pl-6">
        <span aria-hidden className="absolute bottom-8 left-2 top-8 w-0.5 rounded-full bg-gradient-to-b from-fuchsia-400 via-violet-500 to-violet-800" />
        {JOURNEY_LEVELS.map((lvl) => {
          const completed = focus ? lvl.level <= focus.journey.completedLevels : false;
          const isCurrent = focus ? !focus.journey.allComplete && lvl.level === focus.journey.current.level : false;
          const locked = focus ? !completed && !isCurrent : false;
          const learners = onLevel.get(lvl.level) ?? [];
          const tasks = isCurrent && focus ? focus.journey.tasks : null;
          return (
            <li
              key={lvl.level}
              data-testid="journey-level"
              className={cn(
                "t-card relative p-4",
                isCurrent && "ring-2 ring-amber-300/70 shadow-[0_0_35px_-10px_rgb(251_191_36/0.6)]",
                locked && "opacity-70",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute -left-[1.32rem] top-8 h-3 w-3 rounded-full ring-4 ring-[#160f2e]",
                  completed ? "bg-green-400" : isCurrent ? "bg-amber-300" : "bg-violet-400/60",
                )}
              />
              {isCurrent && (
                <span className="absolute -top-2.5 left-4 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-2.5 py-0.5 text-[10px] font-black text-amber-950">
                  Current Level
                </span>
              )}
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-black",
                    completed
                      ? "bg-gradient-to-br from-green-400 to-emerald-600"
                      : isCurrent
                        ? "bg-gradient-to-br from-violet-500 to-fuchsia-600"
                        : "bg-white/[0.08]",
                  )}
                >
                  {locked ? <Lock className="h-5 w-5" /> : completed ? "✓" : lvl.level}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-violet-200/70">Level {lvl.level}</p>
                  <p className="truncate text-lg font-black">{lvl.name}</p>
                </div>
                <div className="flex flex-col items-center text-center">
                  <span aria-hidden className="text-3xl">{lvl.rewardEmoji}</span>
                  <span className="text-[11px] font-bold text-amber-200">{lvl.reward}</span>
                </div>
              </div>

              {locked ? (
                <p className="mt-2 text-sm text-violet-200/70">Complete Level {lvl.level - 1} to unlock</p>
              ) : (
              <ul className="mt-3 space-y-2">
                {(tasks ?? lvl.tasks.map((t) => ({ ...t, value: 0, done: completed }))).map((t) => (
                  <li key={t.id}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className={cn("font-semibold", t.done && "text-green-300")}>
                        {t.done ? "✅" : "▫️"} {t.label}
                      </span>
                      {tasks && (
                        <span className="shrink-0 text-xs text-violet-200/75">
                          {Math.min(t.value, t.target)}/{t.target}
                        </span>
                      )}
                    </div>
                    {tasks && <ProgressBar value={t.value / t.target} tone={t.done ? "green" : "violet"} label={t.label} />}
                  </li>
                ))}
              </ul>
              )}

              {!focus && (
                <div className="mt-3 flex items-center gap-2 border-t border-white/5 pt-3">
                  <div className="flex -space-x-2">
                    {learners.slice(0, 5).map((s) => (
                      <Link key={s.id} href={`/admin/levels?student=${s.id}`} title={s.name}>
                        <StudentAvatar id={s.id} name={s.name} size="sm" />
                      </Link>
                    ))}
                  </div>
                  <span className="text-xs text-violet-200/75">
                    {learners.length === 0
                      ? "No students on this level"
                      : `${learners.length} student${learners.length === 1 ? "" : "s"} on this level`}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="t-card flex items-center gap-3 bg-gradient-to-r from-violet-700/40 to-fuchsia-700/30 px-4 py-3 text-sm font-bold">
        <span aria-hidden className="text-2xl">🏆</span>
        Complete levels to earn certificates, medals, exclusive merchandise and more!
      </p>

      {!focus && roster.length > 0 && (
        <section>
          <SectionHeader icon="🎯" title="Closest to the next reward" />
          <ul className="t-card divide-y divide-white/5">
            {[...roster]
              .filter((s) => !s.journey.allComplete)
              .sort((a, b) => b.journey.fractional - a.journey.fractional)
              .slice(0, 5)
              .map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/levels?student=${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04]">
                    <StudentAvatar id={s.id} name={s.name} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black">{s.name}</span>
                      <span className="block text-[11px] text-violet-200/70">
                        Level {s.journey.current.level} → {s.journey.current.rewardEmoji} {s.journey.current.reward}
                      </span>
                      <span className="mt-1 block">
                        <ProgressBar value={s.journey.fractional} tone="gold" label={`${s.name} level progress`} />
                      </span>
                    </span>
                    <span className="text-sm font-black text-amber-300">{Math.round(s.journey.fractional * 100)}%</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
