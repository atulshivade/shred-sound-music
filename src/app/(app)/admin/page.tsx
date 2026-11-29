import Link from "next/link";
import { ChevronRight, Crown, Heart } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import {
  getHouseStandings,
  getLeaders,
  getPendingReviews,
  getRecentPublished,
  getSchoolSummary,
  getStudentOptions,
  loadSchool,
} from "@/lib/teacher-data";
import { HOUSES } from "@/lib/journey";
import { firstName } from "@/components/student/visuals";
import { StudentAvatar } from "@/components/student/avatar";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { SectionHeader, StatTile, StatusPill } from "@/components/teacher/ui";
import { ReviewQueue } from "@/components/teacher/review-queue";
import { UploadStudentVideoButton } from "@/components/teacher/upload-student-video";
import { compactNumber, instrumentName } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

const QUICK_LINKS = [
  { href: "/admin/challenges?create=1", emoji: "🏆", label: "Create Challenge" },
  { href: "/admin/learn?upload=1", emoji: "🎓", label: "Upload Lesson" },
  { href: "/admin/students", emoji: "👥", label: "My Students" },
  { href: "/admin/levels", emoji: "🚀", label: "Levels & Rewards" },
];

export default async function TeacherHomePage({
  searchParams,
}: {
  searchParams: Promise<{ review?: string }>;
}) {
  const [session, { review }] = await Promise.all([requireAdmin(), searchParams]);
  const [summary, houses, leaders, pending, recent, students, { roster }] = await Promise.all([
    getSchoolSummary(),
    getHouseStandings(),
    getLeaders(),
    getPendingReviews(),
    getRecentPublished(6),
    getStudentOptions(),
    loadSchool(),
  ]);
  const attention = roster.filter((s) => s.status === "NEEDS_ATTENTION").slice(0, 4);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Teacher Dashboard"
        subtitle={`Welcome back, ${firstName(session.user.name)}! 🎶`}
        right={<UploadStudentVideoButton students={students} />}
      />

      <section className="t-card p-4">
        <SectionHeader icon="🏆" title="House Championship" href="/admin/insights" />
        <div className="flex items-stretch gap-3">
          <ul className="grid flex-1 grid-cols-4 gap-2">
            {houses.standings.map((h) => {
              const meta = HOUSES[h.house];
              return (
                <li key={h.house} className="flex flex-col items-center gap-1 text-center">
                  <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-black">{h.pct}%</span>
                  <span className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br ${meta.ring} p-[3px] shadow-lg`}>
                    <span className="grid h-full w-full place-items-center rounded-full bg-[#1a1433] text-2xl">
                      {meta.emoji}
                    </span>
                  </span>
                  <span className="text-xs font-black">{meta.name}</span>
                  <span className="text-[10px] text-violet-200/60">{compactNumber(h.points)} pts</span>
                </li>
              );
            })}
          </ul>
          <div className="hidden w-px bg-violet-400/20 sm:block" />
          <div className="hidden grid-cols-2 gap-2 sm:grid">
            <Leader emoji="🏆" title={`Student of the Year ${leaders.yearLabel}`} leader={leaders.year} />
            <Leader emoji="📅" title={`Student of the Month ${leaders.monthLabel}`} leader={leaders.month} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
          <Leader emoji="🏆" title={`Student of the Year ${leaders.yearLabel}`} leader={leaders.year} />
          <Leader emoji="📅" title={`Student of the Month ${leaders.monthLabel}`} leader={leaders.month} />
        </div>
        {houses.unassigned > 0 && (
          <p className="mt-3 text-xs text-violet-200/70">
            {houses.unassigned} student{houses.unassigned === 1 ? " has" : "s have"} no house yet —{" "}
            <Link href="/admin/insights#houses" className="font-bold text-fuchsia-300">
              assign houses
            </Link>
            .
          </p>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon="👥" value={summary.totalStudents} label="Total Students" />
        <StatTile icon="⭐" value={summary.topPerformers} label="Top Performers" />
        <StatTile icon="🪙" value={compactNumber(summary.totalPoints)} label="Total Points" />
        <StatTile icon="🎬" value={summary.totalPerformances} label="Performances" />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK_LINKS.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="t-tile flex flex-col items-center gap-1.5 px-3 py-4 text-center text-sm font-black transition-colors hover:border-fuchsia-400/50 hover:bg-white/10"
          >
            <span aria-hidden className="text-3xl">{q.emoji}</span>
            {q.label}
          </Link>
        ))}
      </section>

      <section>
        <SectionHeader
          icon="🎬"
          title={`Waiting for Approval (${pending.length})`}
          href="/admin/evaluate"
          linkLabel="Review studio"
        />
        <ReviewQueue
          deepLinked={review ?? null}
          items={pending.map((p) => ({ ...p, submittedAt: p.submittedAt.toISOString() }))}
        />
      </section>

      {attention.length > 0 && (
        <section>
          <SectionHeader icon="💛" title="Needs Attention" href="/admin/students?filter=attention" />
          <ul className="t-card divide-y divide-white/5">
            {attention.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/students/${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-white/5">
                  <StudentAvatar id={s.id} name={s.name} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-black">{s.name}</span>
                    <span className="block text-xs text-violet-200/70">
                      {instrumentName(s.instrument)} · no practice in the last 2 weeks
                    </span>
                  </span>
                  <StatusPill status={s.status} />
                  <ChevronRight className="h-4 w-4 text-violet-300/60" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <SectionHeader icon="✨" title="Recently Published" href="/feed" linkLabel="Open feed" />
        {recent.length === 0 ? (
          <p className="t-card px-5 py-6 text-center text-sm text-violet-200/70">
            Approved videos show up here.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {recent.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/students/${p.studentId}?tab=submissions`} className="t-card block overflow-hidden">
                  <span className="relative block aspect-video bg-black/40">
                    {p.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- remote thumbnail hosts vary per provider
                      <img src={p.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden className="absolute inset-0 grid place-items-center text-3xl">🎵</span>
                    )}
                    {p.isBestPerformer && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-amber-950">
                        <Crown className="h-3 w-3" /> Best
                      </span>
                    )}
                  </span>
                  <span className="block p-2.5">
                    <span className="block truncate text-sm font-black">{p.title ?? "Performance"}</span>
                    <span className="flex items-center justify-between text-xs text-violet-200/70">
                      <span className="truncate">{p.studentName}</span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3" /> {p.likesCount}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Leader({
  emoji,
  title,
  leader,
}: {
  emoji: string;
  title: string;
  leader: { student: { id: string; name: string }; points: number } | null;
}) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-2xl shadow-lg shadow-amber-900/40">
        {emoji}
      </span>
      <span className="text-[10px] font-black leading-tight text-amber-100">{title}</span>
      {leader ? (
        <Link href={`/admin/students/${leader.student.id}`} className="text-xs font-black text-white hover:underline">
          {firstName(leader.student.name)} · {compactNumber(leader.points)}
        </Link>
      ) : (
        <span className="text-[10px] text-violet-200/60">Not yet awarded</span>
      )}
    </div>
  );
}
