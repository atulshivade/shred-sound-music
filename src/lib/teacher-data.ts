import { cache } from "react";
import { desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  challengeTargets,
  challenges,
  feedback,
  homeworkAssignments,
  lessons,
  performances,
  studentFeedback,
  users,
  xpEvents,
  type House,
  type Instrument,
  type SkillLevel,
} from "@/db/schema";
import { buildStudentStats } from "@/lib/gamification";
import {
  journeyFor,
  studentStatus,
  type JourneyProgress,
  type JourneyStats,
  type StudentStatus,
} from "@/lib/journey";
import { canSeeChallenge } from "@/lib/challenge-audience";
import { findHomework } from "@/lib/learn-content";

/**
 * Read models for the teacher portal. Every teacher sees the whole school, so
 * one request-scoped load of students, submissions and the XP ledger feeds the
 * roster, the overview chart, house standings and notifications.
 */

const DAY_MS = 86_400_000;

export type RosterStudent = {
  id: string;
  name: string;
  email: string;
  points: number;
  instrument: Instrument | null;
  skillLevel: SkillLevel | null;
  house: House | null;
  createdAt: Date;
  stats: JourneyStats;
  journey: JourneyProgress;
  lastActiveAt: Date | null;
  status: StudentStatus;
  pendingCount: number;
};

type EventRow = {
  userId: string;
  sourceKey: string;
  amount: number;
  reason: string | null;
  createdAt: Date;
};

function groupBy<T, K>(rows: readonly T[], key: (r: T) => K): Map<K, T[]> {
  const out = new Map<K, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = out.get(k);
    if (list) list.push(r);
    else out.set(k, [r]);
  }
  return out;
}

function latest(dates: (Date | null | undefined)[]): Date | null {
  let best: Date | null = null;
  for (const d of dates) if (d && (!best || d > best)) best = d;
  return best;
}

export const loadSchool = cache(async () => {
  const [students, perfs, events, homework] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        points: users.points,
        instrument: users.primaryInstrument,
        skillLevel: users.skillLevel,
        house: users.house,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.role, "STUDENT"))
      .orderBy(users.name),
    db
      .select({
        id: performances.id,
        studentId: performances.studentId,
        challengeId: performances.challengeId,
        status: performances.status,
        instrument: performances.instrument,
        isBestPerformer: performances.isBestPerformer,
        likesCount: performances.likesCount,
        submittedAt: performances.submittedAt,
      })
      .from(performances),
    db
      .select({
        userId: xpEvents.userId,
        sourceKey: xpEvents.sourceKey,
        amount: xpEvents.amount,
        reason: xpEvents.reason,
        createdAt: xpEvents.createdAt,
      })
      .from(xpEvents)
      .orderBy(desc(xpEvents.createdAt)),
    db
      .select({
        studentId: homeworkAssignments.studentId,
        completedAt: homeworkAssignments.completedAt,
      })
      .from(homeworkAssignments),
  ]);

  const perfsByStudent = groupBy(perfs, (p) => p.studentId);
  const eventsByStudent = groupBy(events as EventRow[], (e) => e.userId);
  const homeworkByStudent = groupBy(homework, (h) => h.studentId);
  const now = new Date();

  const roster: RosterStudent[] = students.map((s) => {
    const own = perfsByStudent.get(s.id) ?? [];
    const evts = eventsByStudent.get(s.id) ?? [];
    const hw = homeworkByStudent.get(s.id) ?? [];
    const stats: JourneyStats = {
      ...buildStudentStats(s.points, own, evts, now),
      homeworkCompleted: hw.filter((h) => h.completedAt).length,
    };
    const lastActiveAt = latest([
      ...own.map((p) => p.submittedAt),
      // Teacher awards are not the student's own activity.
      ...evts.filter((e) => isStudentActivity(e.sourceKey)).map((e) => e.createdAt),
      ...hw.map((h) => h.completedAt),
    ]);
    return {
      id: s.id,
      name: s.name ?? s.email,
      email: s.email,
      points: s.points,
      instrument: s.instrument,
      skillLevel: s.skillLevel,
      house: s.house,
      createdAt: s.createdAt,
      stats,
      journey: journeyFor(stats),
      lastActiveAt,
      status: studentStatus(lastActiveAt, s.createdAt, now),
      pendingCount: own.filter((p) => p.status === "PENDING").length,
    };
  });

  return { roster, perfs, events: events as EventRow[], homework, now };
});

function isStudentActivity(sourceKey: string) {
  return sourceKey.startsWith("quiz:") || sourceKey.startsWith("homework:");
}

/* ------------------------------ Headline numbers ------------------------------ */

export async function getSchoolSummary() {
  const { roster, perfs } = await loadSchool();
  const crowned = new Set(perfs.filter((p) => p.isBestPerformer).map((p) => p.studentId));
  return {
    totalStudents: roster.length,
    topPerformers: crowned.size,
    totalPoints: roster.reduce((sum, s) => sum + s.points, 0),
    pendingReviews: perfs.filter((p) => p.status === "PENDING").length,
    totalPerformances: perfs.length,
    needsAttention: roster.filter((s) => s.status === "NEEDS_ATTENTION").length,
  };
}

/* ------------------------------ Progress overview ------------------------------ */

export type OverviewPoint = { label: string; value: number };

export async function getProgressOverview(months = 3) {
  const { roster, perfs, events, homework, now } = await loadSchool();
  const starts: Date[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    starts.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)));
  }
  const windowStart = starts[0];

  const activity: { studentId: string; at: Date }[] = [
    ...perfs.map((p) => ({ studentId: p.studentId, at: p.submittedAt })),
    ...events
      .filter((e) => isStudentActivity(e.sourceKey))
      .map((e) => ({ studentId: e.userId, at: e.createdAt })),
    ...homework
      .filter((h) => h.completedAt)
      .map((h) => ({ studentId: h.studentId, at: h.completedAt as Date })),
  ];

  const series: OverviewPoint[] = starts.map((start, i) => {
    const end = starts[i + 1] ?? new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const enrolled = roster.filter((s) => s.createdAt < end).length;
    const active = new Set(
      activity.filter((a) => a.at >= start && a.at < end).map((a) => a.studentId),
    ).size;
    return {
      label: start.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      value: enrolled === 0 ? 0 : Math.round((active / enrolled) * 100),
    };
  });

  const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
  const activeThisWeek = new Set(
    activity.filter((a) => a.at >= weekAgo).map((a) => a.studentId),
  ).size;

  return {
    months,
    series,
    lessonsDone:
      events.filter((e) => e.sourceKey.startsWith("homework:") && e.createdAt >= windowStart).length +
      homework.filter((h) => h.completedAt && h.completedAt >= windowStart).length,
    videosShared: perfs.filter((p) => p.submittedAt >= windowStart).length,
    pointsEarned: events
      .filter((e) => e.createdAt >= windowStart && e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0),
    practiceRate: roster.length === 0 ? 0 : Math.round((activeThisWeek / roster.length) * 100),
  };
}

/* ------------------------------ Houses & leaders ------------------------------ */

export async function getHouseStandings() {
  const { roster } = await loadSchool();
  const houses: House[] = ["MELODY", "RHYTHM", "HARMONY", "TEMPO"];
  const totals = houses.map((house) => {
    const members = roster.filter((s) => s.house === house);
    return {
      house,
      members: members.length,
      points: members.reduce((sum, s) => sum + s.points, 0),
    };
  });
  const top = Math.max(0, ...totals.map((t) => t.points));
  return {
    standings: totals.map((t) => ({
      ...t,
      pct: top === 0 ? 0 : Math.round((t.points / top) * 100),
    })),
    unassigned: roster.filter((s) => !s.house).length,
  };
}

/** Most points earned this month / this year, from the XP ledger. */
export async function getLeaders() {
  const { roster, events, now } = await loadSchool();
  const names = new Map(roster.map((s) => [s.id, s]));
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));

  function leader(since: Date) {
    const totals = new Map<string, number>();
    for (const e of events) {
      if (e.createdAt < since || e.amount <= 0 || !names.has(e.userId)) continue;
      totals.set(e.userId, (totals.get(e.userId) ?? 0) + e.amount);
    }
    let bestId: string | null = null;
    let best = 0;
    for (const [id, pts] of totals) {
      if (pts > best) {
        best = pts;
        bestId = id;
      }
    }
    return bestId ? { student: names.get(bestId)!, points: best } : null;
  }

  return {
    month: leader(monthStart),
    year: leader(yearStart),
    monthLabel: now.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
    yearLabel: String(now.getUTCFullYear()),
  };
}

/* ------------------------------ Notifications ------------------------------ */

export type TeacherNotification = {
  id: string;
  kind: "APPROVAL" | "ACHIEVEMENT" | "REWARD";
  title: string;
  text: string;
  at: string;
  href: string;
};

export async function getTeacherNotifications(): Promise<TeacherNotification[]> {
  const [{ roster, events, now }, pending] = await Promise.all([
    loadSchool(),
    getPendingReviews(),
  ]);
  const names = new Map(roster.map((s) => [s.id, s.name]));
  const since = new Date(now.getTime() - 14 * DAY_MS);
  const out: TeacherNotification[] = pending.map((p) => ({
    id: `approval:${p.id}`,
    kind: "APPROVAL",
    title: "Video Approval Request",
    text: `${p.studentName} uploaded a performance video. Please review.`,
    at: p.submittedAt.toISOString(),
    href: `/admin?review=${p.id}`,
  }));

  for (const e of events) {
    if (e.createdAt < since) break;
    const name = names.get(e.userId);
    if (!name) continue;
    if (e.sourceKey.startsWith("quiz:") && e.amount > 0) {
      out.push({
        id: `xp:${e.userId}:${e.sourceKey}`,
        kind: "ACHIEVEMENT",
        title: "New Achievement",
        text: `${name} aced the daily music quiz (+${e.amount} points).`,
        at: e.createdAt.toISOString(),
        href: `/admin/students/${e.userId}`,
      });
    } else if (e.sourceKey.startsWith("teacher-award:") || e.sourceKey.startsWith("feedback:")) {
      out.push({
        id: `xp:${e.userId}:${e.sourceKey}`,
        kind: "REWARD",
        title: "Reward Update",
        text: `${name} received +${e.amount} points${e.reason ? ` — ${e.reason}` : ""}.`,
        at: e.createdAt.toISOString(),
        href: `/admin/students/${e.userId}?tab=rewards`,
      });
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
}

/* ------------------------------ Review queue ------------------------------ */

export async function getPendingReviews() {
  return db
    .select({
      id: performances.id,
      title: performances.title,
      caption: performances.caption,
      instrument: performances.instrument,
      videoProvider: performances.videoProvider,
      videoUrl: performances.videoUrl,
      thumbnailUrl: performances.thumbnailUrl,
      submittedAt: performances.submittedAt,
      studentId: users.id,
      studentName: sql<string>`coalesce(${users.name}, ${users.email})`,
      challengeTitle: challenges.title,
    })
    .from(performances)
    .innerJoin(users, eq(performances.studentId, users.id))
    .innerJoin(challenges, eq(performances.challengeId, challenges.id))
    .where(eq(performances.status, "PENDING"))
    .orderBy(desc(performances.submittedAt))
    .limit(50);
}

export type PendingReview = Awaited<ReturnType<typeof getPendingReviews>>[number];

export async function getRecentPublished(limit = 6) {
  return db
    .select({
      id: performances.id,
      title: performances.title,
      instrument: performances.instrument,
      thumbnailUrl: performances.thumbnailUrl,
      videoProvider: performances.videoProvider,
      isBestPerformer: performances.isBestPerformer,
      likesCount: performances.likesCount,
      submittedAt: performances.submittedAt,
      studentId: users.id,
      studentName: sql<string>`coalesce(${users.name}, ${users.email})`,
    })
    .from(performances)
    .innerJoin(users, eq(performances.studentId, users.id))
    .where(eq(performances.status, "PUBLISHED"))
    .orderBy(desc(performances.submittedAt))
    .limit(limit);
}

/* ------------------------------ Feedback history ------------------------------ */

export type FeedbackHistoryItem = {
  id: string;
  studentId: string;
  studentName: string;
  note: string;
  points: number;
  at: Date;
  context: string | null;
};

export async function getFeedbackHistory(opts: { studentId?: string; limit?: number } = {}) {
  const limit = opts.limit ?? 10;
  const [a, b] = await Promise.all([
    db
      .select({
        id: studentFeedback.id,
        studentId: studentFeedback.studentId,
        studentName: sql<string>`coalesce(${users.name}, ${users.email})`,
        note: studentFeedback.note,
        points: studentFeedback.points,
        at: studentFeedback.createdAt,
      })
      .from(studentFeedback)
      .innerJoin(users, eq(studentFeedback.studentId, users.id))
      .where(opts.studentId ? eq(studentFeedback.studentId, opts.studentId) : undefined)
      .orderBy(desc(studentFeedback.createdAt))
      .limit(limit),
    db
      .select({
        id: feedback.id,
        studentId: performances.studentId,
        studentName: sql<string>`coalesce(${users.name}, ${users.email})`,
        note: feedback.note,
        at: feedback.createdAt,
        context: performances.title,
      })
      .from(feedback)
      .innerJoin(performances, eq(feedback.performanceId, performances.id))
      .innerJoin(users, eq(performances.studentId, users.id))
      .where(opts.studentId ? eq(performances.studentId, opts.studentId) : undefined)
      .orderBy(desc(feedback.createdAt))
      .limit(limit),
  ]);
  const items: FeedbackHistoryItem[] = [
    ...a.map((r) => ({ ...r, context: null })),
    ...b.map((r) => ({ ...r, points: 0, context: r.context ?? "Performance" })),
  ];
  return items.sort((x, y) => y.at.getTime() - x.at.getTime()).slice(0, limit);
}

/* ------------------------------ Student profile ------------------------------ */

export type ActivityItem = {
  id: string;
  kind: "SUBMITTED" | "APPROVED" | "FEEDBACK" | "POINTS" | "PRACTICE" | "QUIZ" | "HOMEWORK";
  title: string;
  detail: string | null;
  at: Date;
  thumbnailUrl?: string | null;
};

export async function getStudentProfile(studentId: string) {
  const { roster, events, now } = await loadSchool();
  const student = roster.find((s) => s.id === studentId);
  if (!student) return null;

  const [submissions, homework, feedbackItems] = await Promise.all([
    db
      .select({
        id: performances.id,
        title: performances.title,
        caption: performances.caption,
        status: performances.status,
        instrument: performances.instrument,
        thumbnailUrl: performances.thumbnailUrl,
        videoUrl: performances.videoUrl,
        videoProvider: performances.videoProvider,
        isBestPerformer: performances.isBestPerformer,
        submittedAt: performances.submittedAt,
        challengeTitle: challenges.title,
        feedbackCount: sql<number>`(select count(*)::int from ${feedback} where ${feedback.performanceId} = ${performances.id})`,
      })
      .from(performances)
      .innerJoin(challenges, eq(performances.challengeId, challenges.id))
      .where(eq(performances.studentId, studentId))
      .orderBy(desc(performances.submittedAt)),
    db
      .select()
      .from(homeworkAssignments)
      .where(eq(homeworkAssignments.studentId, studentId))
      .orderBy(desc(homeworkAssignments.createdAt)),
    getFeedbackHistory({ studentId, limit: 30 }),
  ]);

  const ownEvents = events.filter((e) => e.userId === studentId);
  const activity: ActivityItem[] = [
    ...submissions.map((p) => ({
      id: `sub:${p.id}`,
      kind: (p.status === "PUBLISHED" ? "APPROVED" : "SUBMITTED") as ActivityItem["kind"],
      title: `${p.status === "PUBLISHED" ? "Approved" : "Submitted"}: ${p.title ?? p.challengeTitle}`,
      detail: p.challengeTitle,
      at: p.submittedAt,
      thumbnailUrl: p.thumbnailUrl,
    })),
    ...feedbackItems.map((f) => ({
      id: `fb:${f.id}`,
      kind: "FEEDBACK" as const,
      title: "Feedback Given",
      detail: `“${f.note}”`,
      at: f.at,
    })),
    ...ownEvents.map((e): ActivityItem => {
      if (e.sourceKey.startsWith("quiz:")) {
        return {
          id: `xp:${e.sourceKey}`,
          kind: "QUIZ",
          title: e.amount > 0 ? `Passed the daily quiz (+${e.amount})` : "Played the daily quiz",
          detail: null,
          at: e.createdAt,
        };
      }
      if (e.sourceKey.startsWith("homework:")) {
        const hw = findHomework(e.sourceKey.split(":")[1] ?? "");
        return {
          id: `xp:${e.sourceKey}`,
          kind: "PRACTICE",
          title: `Practised: ${hw?.title ?? "Homework"}`,
          detail: null,
          at: e.createdAt,
        };
      }
      return {
        id: `xp:${e.sourceKey}`,
        kind: "POINTS",
        title: `Earned ${e.amount} Points`,
        detail: e.reason,
        at: e.createdAt,
      };
    }),
    ...homework
      .filter((h) => h.completedAt)
      .map((h) => ({
        id: `hw:${h.id}`,
        kind: "HOMEWORK" as const,
        title: `Completed: ${h.title}`,
        detail: null,
        at: h.completedAt as Date,
      })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const rewards = ownEvents
    .filter((e) => e.amount > 0)
    .map((e) => ({ key: e.sourceKey, amount: e.amount, reason: e.reason, at: e.createdAt }));

  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthly = new Map<string, number>();
  for (const s of roster) monthly.set(s.id, 0);
  for (const e of events) {
    if (e.createdAt >= monthStart && e.amount > 0 && monthly.has(e.userId)) {
      monthly.set(e.userId, (monthly.get(e.userId) ?? 0) + e.amount);
    }
  }
  const topThisMonth =
    (monthly.get(studentId) ?? 0) > 0 &&
    [...monthly.values()].every((v) => v <= (monthly.get(studentId) ?? 0));

  const housePoints = student.house
    ? roster.filter((s) => s.house === student.house).reduce((sum, s) => sum + s.points, 0)
    : 0;

  return { student, submissions, homework, feedback: feedbackItems, activity, rewards, topThisMonth, housePoints };
}

export type StudentProfile = NonNullable<Awaited<ReturnType<typeof getStudentProfile>>>;

/* ------------------------------ Challenges ------------------------------ */

export async function getTeacherChallenges() {
  const [{ roster }, rows, targets] = await Promise.all([
    loadSchool(),
    db
      .select({
        challenge: challenges,
        submissions: sql<number>`count(${performances.id})::int`,
        participants: sql<number>`count(distinct ${performances.studentId})::int`,
      })
      .from(challenges)
      .leftJoin(performances, eq(performances.challengeId, challenges.id))
      .where(ne(challenges.challengeType, "SHOWCASE"))
      .groupBy(challenges.id)
      .orderBy(desc(challenges.createdAt)),
    db.select().from(challengeTargets),
  ]);

  const targetsByStudent = groupBy(targets, (t) => t.studentId);
  const audiences = roster.map((s) => ({
    instrument: s.instrument,
    targetedChallengeIds: new Set((targetsByStudent.get(s.id) ?? []).map((t) => t.challengeId)),
  }));

  return rows.map((r) => {
    const eligible = audiences.filter((a) => canSeeChallenge(r.challenge, a)).length;
    return {
      ...r.challenge,
      submissions: Number(r.submissions),
      participants: Number(r.participants),
      eligible,
      progress: eligible === 0 ? 0 : Math.min(1, Number(r.participants) / eligible),
    };
  });
}

export type TeacherChallenge = Awaited<ReturnType<typeof getTeacherChallenges>>[number];

/* ------------------------------ Lessons ------------------------------ */

export async function getLessons() {
  return db.select().from(lessons).orderBy(desc(lessons.createdAt));
}

export async function getStudentOptions() {
  const { roster } = await loadSchool();
  return roster.map((s) => ({ id: s.id, name: s.name, instrument: s.instrument }));
}

export type StudentOption = Awaited<ReturnType<typeof getStudentOptions>>[number];
