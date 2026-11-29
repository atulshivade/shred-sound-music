import { requireAdmin } from "@/lib/auth";
import {
  getFeedbackHistory,
  getProgressOverview,
  getSchoolSummary,
  loadSchool,
} from "@/lib/teacher-data";
import { HOUSES } from "@/lib/journey";
import { PageTitle } from "@/components/teacher/teacher-topbar";
import { SectionHeader, StatTile } from "@/components/teacher/ui";
import { StudentList, type StudentRow } from "@/components/teacher/student-list";
import { ProgressOverviewCard } from "@/components/teacher/progress-overview";
import { FeedbackHistoryList } from "@/components/teacher/feedback-history";
import { compactNumber, instrumentName, skillName } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

export default async function MyStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const [, { filter }] = await Promise.all([requireAdmin(), searchParams]);
  const [{ roster }, summary, overview, feedback] = await Promise.all([
    loadSchool(),
    getSchoolSummary(),
    getProgressOverview(3),
    getFeedbackHistory({ limit: 4 }),
  ]);

  const rows: StudentRow[] = roster.map((s) => ({
    id: s.id,
    name: s.name,
    subtitle: `${instrumentName(s.instrument)} · ${skillName(s.skillLevel)}`,
    level: s.journey.current.level,
    progress: s.journey.fractional,
    status: s.status,
    pendingCount: s.pendingCount,
    houseEmoji: s.house ? HOUSES[s.house].emoji : null,
  }));

  return (
    <div className="space-y-6">
      <PageTitle title="My Students" back="/admin" />
      <section className="grid grid-cols-3 gap-3">
        <StatTile icon="👥" value={summary.totalStudents} label="Total Students" />
        <StatTile icon="⭐" value={summary.topPerformers} label="Top Performers" />
        <StatTile icon="🪙" value={compactNumber(summary.totalPoints)} label="Total Points" />
      </section>

      {rows.length === 0 ? (
        <p className="t-card px-5 py-8 text-center text-sm text-violet-200/70">
          No students yet. They appear here as soon as they sign up.
        </p>
      ) : (
        <StudentList rows={rows} initialFilter={filter === "attention" ? "attention" : "all"} />
      )}

      <ProgressOverviewCard overview={overview} />

      <section>
        <SectionHeader icon="💬" title="Teacher Feedback History" href="/admin/insights#feedback" />
        <FeedbackHistoryList items={feedback} />
      </section>
    </div>
  );
}
