import { desc } from "drizzle-orm";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getActiveChallenges, getPublishedPerformances } from "@/lib/queries";
import {
  getCommentCounts,
  getQuizAttemptToday,
  getReactionCounts,
  getStudentDashboard,
  getTeacherNotes,
  getViewerReactions,
} from "@/lib/student-data";
import { getHouseBoard } from "@/lib/house-board";
import { challengeDay, XP_REWARDS } from "@/lib/gamification";
import { openChallengesFor } from "@/lib/challenge-audience";
import { quizOfTheDay } from "@/lib/learn-content";
import { PageHeader } from "@/components/student/page-header";
import { NotificationsBell, type StudentNotification } from "@/components/student/notifications-bell";
import { FeedShortCard } from "@/components/student/feed-short-card";
import { ChallengePromo, HouseBanner, LearnPromo, QuizPromo } from "@/components/student/feed-sections";
import { timeAgo } from "@/components/teacher/format";

export const dynamic = "force-dynamic";

const FEED_LIMIT = 20;

export default async function FeedPage() {
  const { user } = await requireUser();
  const quiz = quizOfTheDay();
  const [published, counts, commentCounts, challenges, dashboard, quizPlayed, teacherNotes, board, latestLesson] =
    await Promise.all([
      getPublishedPerformances(),
      getReactionCounts(),
      getCommentCounts(),
      getActiveChallenges(),
      getStudentDashboard(user.id),
      getQuizAttemptToday(user.id, quiz.id),
      getTeacherNotes(user.id),
      getHouseBoard(),
      db.select().from(lessons).orderBy(desc(lessons.createdAt)).limit(1),
    ]);

  const videos = published.slice(0, FEED_LIMIT);
  const mine = await getViewerReactions(user.id, videos.map((v) => v.performance.id));
  const [challenge] = await openChallengesFor(user, challenges);
  const lesson = latestLesson[0];

  const fromVideos: StudentNotification[] = dashboard.own.slice(0, 8).map((p) => ({
    id: p.id,
    at: new Date(p.submittedAt).toISOString(),
    emoji: p.status === "PUBLISHED" ? "✅" : p.status === "REJECTED" ? "💬" : "⏳",
    text:
      p.status === "PUBLISHED"
        ? `“${p.title ?? p.challengeTitle}” was approved and is live!`
        : p.status === "REJECTED"
          ? `Your teacher left notes on “${p.title ?? p.challengeTitle}” — try again!`
          : `“${p.title ?? p.challengeTitle}” is waiting for teacher review`,
  }));
  const fromTeacher: StudentNotification[] = [
    ...teacherNotes.map((n) => ({
      id: `note-${n.id}`,
      at: new Date(n.createdAt).toISOString(),
      emoji: "💬",
      text: `Your teacher says: “${n.note.length > 120 ? `${n.note.slice(0, 117)}…` : n.note}”${n.points > 0 ? ` (+${n.points} pts)` : ""}`,
    })),
    ...dashboard.events
      .filter((e) => e.sourceKey.startsWith("teacher-award:"))
      .slice(0, 5)
      .map((e) => ({
        id: e.sourceKey,
        at: new Date(e.createdAt).toISOString(),
        emoji: "⭐",
        text: `Your teacher awarded you +${e.amount} points${e.reason ? ` — ${e.reason}` : "!"}`,
      })),
  ];
  const notifications = [...fromVideos, ...fromTeacher]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  // "DAY 3/30" only reads well for short-run challenges; long ones show a NEW tag.
  const day = challenge ? challengeDay(challenge) : null;

  const card = (v: (typeof videos)[number]) => (
    <FeedShortCard
      key={v.performance.id}
      performance={v.performance}
      student={v.student}
      challengeTitle={v.challenge.title}
      counts={counts[v.performance.id]}
      mine={mine[v.performance.id]}
      commentCount={commentCounts[v.performance.id] ?? 0}
    />
  );

  return (
    <>
      <PageHeader showLogo title="🎵 Your Feed" right={<NotificationsBell items={notifications} />} />
      <div style={{ containerType: "inline-size" }} className="flex flex-col gap-[9px] bg-gradient-to-b from-[#0c0a1c] to-transparent px-2.5 pb-2 pt-1.5">
        <HouseBanner board={board} />
        {videos.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-white/10 px-6 py-8 text-center text-sm text-zinc-400">
            No videos yet — tap ＋ and be the first to shred! 🎸
          </p>
        ) : (
          card(videos[0])
        )}
        <QuizPromo reward={XP_REWARDS.quizCorrect} ago="1d ago" played={quizPlayed != null} />
        {challenge && (
          <ChallengePromo
            challengeId={challenge.id}
            title={challenge.title}
            ago={timeAgo(challenge.createdAt)}
            day={day}
          />
        )}
        {lesson && <LearnPromo title={lesson.title} ago={timeAgo(lesson.createdAt)} thumbnail={lesson.thumbnailUrl} />}
        {videos.slice(1).map(card)}
      </div>
    </>
  );
}
