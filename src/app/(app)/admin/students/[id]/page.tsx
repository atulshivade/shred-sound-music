import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Play } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import {
  getStudentOptions,
  getStudentProfile,
  type ActivityItem,
  type StudentProfile,
} from "@/lib/teacher-data";
import { HOUSES } from "@/lib/journey";
import { cn } from "@/lib/utils";
import { StudentAvatar } from "@/components/student/avatar";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { ProgressBar, SectionHeader, StatusPill } from "@/components/teacher/ui";
import { HomeworkToggle, StudentQuickActions } from "@/components/teacher/student-actions";
import { LevelMilestones } from "@/components/teacher/milestones";
import { FeedbackHistoryList } from "@/components/teacher/feedback-history";
import { UploadStudentVideoButton } from "@/components/teacher/upload-student-video";
import { compactNumber, instrumentName, shortDate, skillName, timeAgo } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "activity", label: "Activity" },
  { id: "progress", label: "Progress" },
  { id: "submissions", label: "Submissions" },
  { id: "rewards", label: "Rewards" },
] as const;

const ACTIVITY_ICON: Record<ActivityItem["kind"], { emoji: string; ring: string }> = {
  SUBMITTED: { emoji: "📤", ring: "bg-sky-500" },
  APPROVED: { emoji: "✔", ring: "bg-green-500" },
  FEEDBACK: { emoji: "💬", ring: "bg-fuchsia-500" },
  POINTS: { emoji: "★", ring: "bg-amber-500" },
  PRACTICE: { emoji: "🎹", ring: "bg-violet-500" },
  QUIZ: { emoji: "❓", ring: "bg-rose-500" },
  HOMEWORK: { emoji: "✔", ring: "bg-sky-500" },
};

const STATUS_CHIP: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Waiting review", cls: "bg-amber-500/20 text-amber-200" },
  PUBLISHED: { label: "Approved", cls: "bg-green-500/20 text-green-300" },
  REJECTED: { label: "Rejected", cls: "bg-rose-500/20 text-rose-300" },
};

export default async function StudentProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, { tab: tabParam }] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [profile, students] = await Promise.all([getStudentProfile(id), getStudentOptions()]);
  if (!profile) notFound();
  const tab = TABS.find((t) => t.id === tabParam)?.id ?? "activity";
  const { student } = profile;
  const { journey } = student;
  const house = student.house ? HOUSES[student.house] : null;
  const totalRewardPoints = profile.rewards.reduce((sum, r) => sum + r.amount, 0);
  const homeworkAndSubs = [
    ...profile.homework.map((h) => ({ kind: "hw" as const, at: h.createdAt, h })),
    ...profile.submissions.map((s) => ({ kind: "sub" as const, at: s.submittedAt, s })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <div className="space-y-5">
      <PageTitle
        title="Student Profile"
        back="/admin/students"
        right={
          <UploadStudentVideoButton
            students={students}
            defaultStudentId={student.id}
            label="Video"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-2 text-xs font-black hover:bg-white/15"
          />
        }
      />

      <section className="grad-teacher-hero relative overflow-hidden rounded-3xl p-5 shadow-xl shadow-fuchsia-950/40">
        <span aria-hidden className="pointer-events-none absolute -right-4 -top-6 text-[7rem] opacity-15">🎹</span>
        <div className="relative flex items-center gap-4">
          <StudentAvatar id={student.id} name={student.name} size="xl" ring />
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-black">{student.name}</h2>
            <p className="text-sm font-bold text-fuchsia-100">
              {instrumentName(student.instrument)} · {skillName(student.skillLevel)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusPill status={student.status} />
              {house && (
                <span className="rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-black">
                  {house.emoji} {house.name} House
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="t-card grid grid-cols-[1fr_1.4fr_1fr] items-center divide-x divide-violet-400/15 py-3">
        <div className="flex flex-col items-center px-2 text-center">
          <span aria-hidden className="text-2xl">⭐</span>
          <span className="text-2xl font-black">{compactNumber(student.points)}</span>
          <span className="text-[11px] text-violet-200/75">Total Points</span>
        </div>
        <Link href={`/admin/levels?student=${student.id}`} className="flex flex-col gap-1 px-3 hover:opacity-90">
          <span className="flex items-center gap-2">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-lg">🛡️</span>
            <span className="leading-tight">
              <span className="block text-sm font-black">Level {journey.current.level}</span>
              <span className="block text-[11px] text-violet-200/75">{journey.current.name}</span>
            </span>
          </span>
          <ProgressBar value={journey.progress} label="Level tasks" />
          <span className="text-center text-[11px] text-violet-200/75">
            {journey.doneCount} / {journey.totalCount} Tasks
          </span>
        </Link>
        <div className="flex flex-col items-center px-2 text-center">
          <span aria-hidden className="text-2xl">{house?.emoji ?? "🏠"}</span>
          <span className="text-sm font-black">{house?.name ?? "No house"}</span>
          <span className="text-lg font-black">{compactNumber(profile.housePoints)}</span>
          <span className="text-[11px] text-violet-200/75">House Points</span>
        </div>
      </section>

      <section>
        <SectionHeader icon="⚡" title="Quick Actions" />
        <StudentQuickActions
          student={{
            id: student.id,
            name: student.name,
            instrument: student.instrument,
            skillLevel: student.skillLevel,
            house: student.house,
          }}
        />
      </section>

      <nav aria-label="Profile sections" className="no-scrollbar flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "activity" ? `/admin/students/${student.id}` : `/admin/students/${student.id}?tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            scroll={false}
            className={cn(
              "flex-1 shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-center text-sm font-black transition-colors",
              t.id === tab
                ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-fuchsia-900/40"
                : "bg-white/[0.06] text-violet-100/80 hover:bg-white/10",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "activity" && (
        <>
          <section>
            <SectionHeader title="Recent Activity" href={`/admin/students/${student.id}?tab=submissions`} linkLabel="See All" />
            {profile.activity.length === 0 ? (
              <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">No activity yet.</p>
            ) : (
              <ol className="t-card relative space-y-4 p-4">
                <span aria-hidden className="absolute bottom-6 left-[2.15rem] top-6 w-px bg-violet-400/20" />
                {profile.activity.slice(0, 6).map((a) => (
                  <li key={a.id} className="relative flex items-center gap-3">
                    <span className={cn("relative grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-black text-white", ACTIVITY_ICON[a.kind].ring)}>
                      {ACTIVITY_ICON[a.kind].emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{a.title}</span>
                      {a.detail && <span className="block truncate text-xs text-violet-100/80">{a.detail}</span>}
                      <span suppressHydrationWarning className="block text-[11px] text-violet-200/55">{timeAgo(a.at)}</span>
                    </span>
                    {a.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail hosts vary per provider
                      <img src={a.thumbnailUrl} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section>
            <SectionHeader icon="📝" title="Homework & Submissions" href={`/admin/students/${student.id}?tab=submissions`} />
            {homeworkAndSubs.length === 0 ? (
              <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">Nothing assigned or submitted yet.</p>
            ) : (
              <ul className="t-card divide-y divide-white/5">
                {homeworkAndSubs.slice(0, 3).map((row) =>
                  row.kind === "sub" ? (
                    <SubmissionRow key={row.s.id} s={row.s} />
                  ) : (
                    <HomeworkRow key={row.h.id} h={row.h} />
                  ),
                )}
              </ul>
            )}
          </section>

          <RewardSummary total={totalRewardPoints} topThisMonth={profile.topThisMonth} studentId={student.id} />

          <section className="t-card p-4">
            <SectionHeader icon="🏆" title="Level Milestones & Rewards" href={`/admin/levels?student=${student.id}`} />
            <LevelMilestones completedLevels={journey.completedLevels} />
          </section>
        </>
      )}

      {tab === "progress" && (
        <>
          <section className="t-card p-4">
            <SectionHeader
              icon="🚀"
              title={`Level ${journey.current.level} – ${journey.current.name}`}
              href={`/admin/levels?student=${student.id}`}
              linkLabel="All levels"
            />
            <ul className="space-y-3">
              {journey.tasks.map((t) => (
                <li key={t.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-bold">
                      {t.done ? "✅" : "⬜"} {t.label}
                    </span>
                    <span className="text-xs text-violet-200/75">
                      {Math.min(t.value, t.target)} / {t.target}
                    </span>
                  </div>
                  <ProgressBar value={t.value / t.target} tone={t.done ? "green" : "violet"} label={t.label} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-violet-200/70">
              Reward for finishing this level: {journey.current.rewardEmoji} {journey.current.reward}
            </p>
          </section>
          <section className="grid grid-cols-3 gap-3">
            {[
              { e: "🎵", v: student.stats.songsCount, l: "Songs submitted" },
              { e: "✅", v: student.stats.publishedCount, l: "Approved videos" },
              { e: "🎹", v: student.stats.practiceSessions, l: "Practice sessions" },
              { e: "❓", v: student.stats.quizzesCorrect, l: "Quizzes passed" },
              { e: "🏆", v: student.stats.challengesCompleted, l: "Challenges done" },
              { e: "🔥", v: student.stats.streak, l: "Day streak" },
            ].map((s) => (
              <div key={s.l} className="t-tile flex flex-col items-center px-2 py-3 text-center">
                <span aria-hidden className="text-xl">{s.e}</span>
                <span className="text-xl font-black">{s.v}</span>
                <span className="text-[11px] text-violet-100/75">{s.l}</span>
              </div>
            ))}
          </section>
          <section>
            <SectionHeader icon="💬" title="Feedback History" />
            <FeedbackHistoryList items={profile.feedback} showStudent={false} />
          </section>
        </>
      )}

      {tab === "submissions" && (
        <>
          <section>
            <SectionHeader icon="🎬" title={`Submissions (${profile.submissions.length})`} />
            {profile.submissions.length === 0 ? (
              <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">No videos submitted yet.</p>
            ) : (
              <ul className="t-card divide-y divide-white/5">
                {profile.submissions.map((s) => (
                  <SubmissionRow key={s.id} s={s} />
                ))}
              </ul>
            )}
          </section>
          <section>
            <SectionHeader icon="🏠" title={`Homework (${profile.homework.length})`} />
            {profile.homework.length === 0 ? (
              <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">
                No homework assigned — use the Homework quick action.
              </p>
            ) : (
              <ul className="t-card divide-y divide-white/5">
                {profile.homework.map((h) => (
                  <HomeworkRow key={h.id} h={h} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {tab === "rewards" && (
        <>
          <RewardSummary total={totalRewardPoints} topThisMonth={profile.topThisMonth} studentId={student.id} />
          <section className="t-card p-4">
            <SectionHeader icon="🏆" title="Level Milestones & Rewards" href={`/admin/levels?student=${student.id}`} />
            <LevelMilestones completedLevels={journey.completedLevels} />
          </section>
          <section>
            <SectionHeader icon="🪙" title="Points History" />
            {profile.rewards.length === 0 ? (
              <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">No points earned yet.</p>
            ) : (
              <ul className="t-card divide-y divide-white/5">
                {profile.rewards.map((r) => (
                  <li key={r.key} className="flex items-center gap-3 px-4 py-3">
                    <span aria-hidden className="text-xl">⭐</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{rewardLabel(r.key, r.reason)}</span>
                      <span className="block text-[11px] text-violet-200/60">{shortDate(r.at)}</span>
                    </span>
                    <span className="font-black text-amber-300">+{r.amount}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function rewardLabel(key: string, reason: string | null) {
  if (key.startsWith("quiz:")) return "Daily quiz correct";
  if (key.startsWith("homework:")) return "Practice session logged";
  if (key.startsWith("feedback:")) return reason ?? "Teacher feedback bonus";
  return reason ?? "Teacher award";
}

function RewardSummary({ total, topThisMonth, studentId }: { total: number; topThisMonth: boolean; studentId: string }) {
  return (
    <section>
      <SectionHeader icon="🎖️" title="Reward Points" href={`/admin/students/${studentId}?tab=rewards`} />
      <div className="grid grid-cols-2 gap-3">
        <div className="t-tile flex items-center justify-center gap-3 px-3 py-4">
          <span aria-hidden className="text-3xl">⭐</span>
          <span>
            <span className="block text-2xl font-black">{compactNumber(total)}</span>
            <span className="block text-xs text-violet-200/75">Points earned</span>
          </span>
        </div>
        <div className="t-tile flex items-center justify-center gap-2 px-3 py-4 text-center">
          <span aria-hidden className="text-2xl">🏆</span>
          <span className={cn("text-sm font-black", topThisMonth ? "text-amber-300" : "text-violet-200/60")}>
            {topThisMonth ? "Top Performer This Month" : "Not top this month yet"}
          </span>
        </div>
      </div>
    </section>
  );
}

type Submission = StudentProfile["submissions"][number];
type Homework = StudentProfile["homework"][number];

function SubmissionRow({ s }: { s: Submission }) {
  const chip = s.feedbackCount > 0 && s.status === "PUBLISHED"
    ? { label: "Feedback Given", cls: "bg-green-600/30 text-green-200" }
    : STATUS_CHIP[s.status];
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="relative grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/40">
        {s.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail hosts vary per provider
          <img src={s.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span aria-hidden>🎬</span>
        )}
        <Play className="relative h-4 w-4 fill-current" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-black">{s.title ?? s.challengeTitle}</span>
        <span className="block truncate text-[11px] text-violet-200/60">
          {s.challengeTitle} · {shortDate(s.submittedAt)}
        </span>
      </span>
      {s.status === "PENDING" ? (
        <Link href={`/admin?review=${s.id}`} className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/25 px-3 py-1 text-xs font-black text-fuchsia-100">
          Review <ArrowRight className="h-3 w-3" />
        </Link>
      ) : (
        <span className={cn("rounded-full px-3 py-1 text-xs font-black", chip.cls)}>{chip.label}</span>
      )}
    </li>
  );
}

function HomeworkRow({ h }: { h: Homework }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-violet-500/20 text-xl">🏠</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-black">{h.title}</span>
        <span className="block truncate text-[11px] text-violet-200/60">
          Homework · {h.dueAt ? `due ${shortDate(h.dueAt)}` : `set ${shortDate(h.createdAt)}`}
        </span>
      </span>
      <HomeworkToggle id={h.id} completed={!!h.completedAt} />
    </li>
  );
}
