import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Clock, Eye, History, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getStudentOptions, getTeacherChallenges, type TeacherChallenge } from "@/lib/teacher-data";
import { cn, formatInstrument } from "@/lib/utils";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { EmptyState, ProgressBar } from "@/components/teacher/ui";
import { CreateChallengeLauncher } from "@/components/teacher/create-challenge";
import { ChallengeCardActions } from "@/components/teacher/challenge-actions";
import { CHALLENGE_IDEAS } from "@/components/teacher/challenge-ideas";
import { shortDate } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

const DAY_MS = 86_400_000;

const TYPE_ICON: Record<string, { emoji: string; tile: string }> = {
  PERFORMANCE: { emoji: "🎵", tile: "from-violet-500 to-fuchsia-600" },
  VIDEO: { emoji: "▶️", tile: "from-sky-500 to-indigo-600" },
  RECOGNITION: { emoji: "👂", tile: "from-emerald-500 to-teal-600" },
  AUDIO: { emoji: "🎤", tile: "from-orange-500 to-rose-600" },
};

function isPast(c: TeacherChallenge, now: Date) {
  return c.status === "CLOSED" || c.status === "ARCHIVED" || c.deadline.getTime() <= now.getTime();
}

function audienceLabel(c: TeacherChallenge) {
  if (c.targetMode === "INSTRUMENT") return `${formatInstrument(c.instrumentFocus)} students`;
  if (c.targetMode === "SELECTED") return `${c.eligible} selected student${c.eligible === 1 ? "" : "s"}`;
  return "All students";
}

export default async function TeacherChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; create?: string; idea?: string }>;
}) {
  const [sp] = await Promise.all([searchParams, requireAdmin()]);
  const [all, students] = await Promise.all([getTeacherChallenges(), getStudentOptions()]);
  const now = new Date();
  const active = all.filter((c) => !isPast(c, now));
  const past = all.filter((c) => isPast(c, now));
  const tab = sp.tab === "past" ? "past" : "active";
  const ideaIndex = sp.idea !== undefined && /^\d+$/.test(sp.idea) && Number(sp.idea) < CHALLENGE_IDEAS.length
    ? Number(sp.idea)
    : undefined;
  const openCreate = sp.create === "1" || ideaIndex !== undefined;

  return (
    <div className="space-y-5">
      <PageTitle title="Challenges" subtitle="Set goals, track progress and reward effort" />

      <nav aria-label="Challenge lists" className="flex gap-2">
        {(
          [
            ["active", `Active Challenges (${active.length})`],
            ["past", `Past Challenges (${past.length})`],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={id === "active" ? "/admin/challenges" : "/admin/challenges?tab=past"}
            aria-current={tab === id ? "page" : undefined}
            scroll={false}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-black transition-colors",
              tab === id
                ? "border-violet-400/50 bg-violet-600/30 text-white"
                : "border-white/10 bg-white/[0.04] text-violet-100/80 hover:bg-white/10",
            )}
          >
            {tab === id && <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-fuchsia-400" />}
            {label}
          </Link>
        ))}
      </nav>

      {tab === "active" ? (
        active.length === 0 ? (
          <EmptyState emoji="🏆" title="No active challenges">Create one below or start from an idea.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {active.map((c) => (
              <ChallengeCard key={c.id} c={c} now={now} past={false} />
            ))}
          </ul>
        )
      ) : past.length === 0 ? (
        <EmptyState emoji="🕰️" title="No past challenges yet">Finished challenges will show up here.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {past.map((c) => (
            <ChallengeCard key={c.id} c={c} now={now} past />
          ))}
        </ul>
      )}

      <CreateChallengeLauncher
        key={`${openCreate}-${ideaIndex ?? ""}`}
        students={students}
        initialOpen={openCreate}
        ideaIndex={ideaIndex}
      />

      {tab === "active" && past.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-black">
              <History className="h-5 w-5 text-fuchsia-300" /> Previous Challenges
            </h2>
            <Link href="/admin/challenges?tab=past" className="flex items-center gap-1 text-sm font-bold text-fuchsia-300 hover:text-fuchsia-200">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="space-y-3">
            {past.slice(0, 3).map((c) => (
              <ChallengeCard key={c.id} c={c} now={now} past />
            ))}
          </ul>
        </section>
      )}

      <section className="t-card p-4">
        <h2 className="mb-3 text-base font-black">💡 Challenge Ideas</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CHALLENGE_IDEAS.map((idea, i) => (
            <li key={idea.title}>
              <Link
                href={`/admin/challenges?idea=${i}`}
                scroll={false}
                className="t-tile flex h-full items-center gap-2 px-3 py-2.5 text-xs font-bold leading-snug hover:border-fuchsia-400/50 hover:bg-white/10"
              >
                <span aria-hidden className="text-lg">{idea.emoji}</span>
                {idea.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ChallengeCard({ c, now, past }: { c: TeacherChallenge; now: Date; past: boolean }) {
  const icon = TYPE_ICON[c.challengeType] ?? TYPE_ICON.PERFORMANCE;
  const daysLeft = Math.max(0, Math.ceil((c.deadline.getTime() - now.getTime()) / DAY_MS));
  const scheduled = !past && c.startsAt && c.startsAt.getTime() > now.getTime();
  const openEnded = c.deadline.getTime() - (c.startsAt ?? c.createdAt).getTime() > 300 * DAY_MS;

  let badge: { text: string; cls: string } | null = null;
  if (past) {
    badge = c.status === "ARCHIVED"
      ? { text: "Archived", cls: "border-white/15 bg-white/[0.06] text-violet-100/80" }
      : c.participants > 0
        ? { text: `Completed on ${shortDate(c.status === "CLOSED" ? c.updatedAt : c.deadline)}`, cls: "border-green-500/40 bg-green-500/15 text-green-300" }
        : { text: "Expired", cls: "border-white/15 bg-white/[0.06] text-violet-100/80" };
  } else if (c.status === "DRAFT") {
    badge = { text: "Draft", cls: "border-amber-400/40 bg-amber-500/15 text-amber-200" };
  } else if (c.status === "PAUSED") {
    badge = { text: "Paused", cls: "border-amber-400/40 bg-amber-500/15 text-amber-200" };
  } else if (scheduled) {
    badge = { text: `Starts ${shortDate(c.startsAt!)}`, cls: "border-sky-400/40 bg-sky-500/15 text-sky-200" };
  } else if (!openEnded) {
    badge = { text: `Ends on ${shortDate(c.deadline)}`, cls: "border-green-500/40 bg-green-500/15 text-green-300" };
  }

  return (
    <li
      data-testid="teacher-challenge"
      className={cn(
        "t-card relative p-4",
        !past && c.status === "ACTIVE" && "border-violet-400/50 shadow-[0_0_30px_-12px_rgb(168_85_247/0.7)]",
        past && "bg-gradient-to-r from-[#2b1d17]/70 to-transparent",
      )}
    >
      <div className="flex gap-3">
        <span
          aria-hidden
          className={cn("grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl shadow-lg", icon.tile)}
        >
          {icon.emoji}
        </span>
        <div className="min-w-0 flex-1">
          {badge && (
            <span className={cn("mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-black", badge.cls)}>
              {badge.text.startsWith("Completed") ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
              {badge.text}
            </span>
          )}
          <h3 className="text-base font-black leading-tight">{c.title}</h3>
          <p className="mt-0.5 line-clamp-2 text-sm text-violet-100/80">{c.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {c.points} Points
            </span>
            {past ? (
              <span className="inline-flex items-center gap-1 text-violet-200/80">
                <CalendarDays className="h-3.5 w-3.5" /> Ended on {shortDate(c.status === "CLOSED" ? c.updatedAt : c.deadline)}
              </span>
            ) : !openEnded ? (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Clock className="h-3.5 w-3.5" /> {daysLeft} Day{daysLeft === 1 ? "" : "s"} Left
              </span>
            ) : (
              <span className="text-violet-200/70">No end date</span>
            )}
            <span className="text-violet-200/70">· {audienceLabel(c)}</span>
          </div>
          {!past && c.status !== "DRAFT" && (
            <div className="mt-2 flex items-center gap-3">
              <div className="flex-1">
                <ProgressBar value={c.progress} label={`${c.title} participation`} />
              </div>
              <span className="text-sm font-black">{Math.round(c.progress * 100)}%</span>
            </div>
          )}
          <p className="mt-1 text-[11px] text-violet-200/60">
            {c.participants}/{c.eligible} students joined · {c.submissions} submission{c.submissions === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {past && (
            <Link
              href={`/challenges/${c.id}`}
              className="inline-flex min-w-[6.5rem] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm font-black hover:bg-white/10"
            >
              <Eye className="h-4 w-4" /> View
            </Link>
          )}
          <ChallengeCardActions id={c.id} title={c.title} status={c.status} past={past} submissions={c.submissions} />
        </div>
      </div>
    </li>
  );
}
